import { useState } from "react";
import {
  Form,
  Link,
  useNavigation,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { eq } from "drizzle-orm";
import { set } from "idb-keyval";
import { db } from "~/lib/db";
import { railroadCrossings as c } from "~/db/schema";
import { crossingId, form71, queryFederal } from "~/lib/federal.server";
import { records, downloadJson } from "~/lib/local-records";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const fields = {
  STREET: "Street",
  CITYNAME: "City",
  COUNTYNAME: "County",
  RailroadCode: "Railroad",
  RailroadSubdivision: "Subdivision",
  RailroadMilepostNumber: "Milepost",
  CrossingType: "Type",
  CrossingPosition: "Position",
  WDCODE: "Warning devices",
  NumberOfMainTracks: "Main tracks",
  MaximumTimetableSpeed: "Timetable speed (mph)",
  WhistleBan: "Whistle ban",
  LATITUDE: "Latitude",
  Longitude: "Longitude",
};
export async function loader({ request }: LoaderFunctionArgs) {
  const raw = new URL(request.url).searchParams.get("id") || "";
  const parsed = crossingId.safeParse(raw);
  if (!parsed.success)
    return {
      error: raw ? "Enter a valid seven-character DOT number." : "",
      id: "",
      result: null,
    };
  const id = parsed.data;
  const [local, remote, forms] = await Promise.allSettled([
    db
      .select({
        STREET: c.street,
        CITYNAME: c.city_name,
        COUNTYNAME: c.county_name,
        RailroadCode: c.railroad_code,
        RailroadSubdivision: c.railroad_subdivision,
        RailroadMilepostNumber: c.railroad_milepost_number,
        CrossingType: c.crossing_type,
        CrossingPosition: c.crossing_position,
        WDCODE: c.wd_code,
        NumberOfMainTracks: c.number_of_main_tracks,
        MaximumTimetableSpeed: c.maximum_timetable_speed,
        WhistleBan: c.whistle_ban,
        LATITUDE: c.latitude,
        Longitude: c.longitude,
      })
      .from(c)
      .where(eq(c.crossing_id, id))
      .limit(1),
    queryFederal("crossing", id),
    form71(id),
  ]);
  const inventory =
    local.status === "fulfilled" ? (local.value[0] ?? null) : null;
  const federal =
    remote.status === "fulfilled"
      ? remote.value.rows.filter((row) => row.CrossingID === id)
      : [];
  const bts = federal.length === 1 ? federal[0] : null;
  const rows = (Object.keys(fields) as Array<keyof typeof fields>).map(
    (key) => {
      const a = String(inventory?.[key] ?? "").trim(),
        b = bts?.[key] ?? "";
      const numeric = [
        "LATITUDE",
        "Longitude",
        "RailroadMilepostNumber",
        "MaximumTimetableSpeed",
        "NumberOfMainTracks",
      ].includes(key);
      const equal =
        numeric &&
        a !== "" &&
        b !== "" &&
        Number.isFinite(Number(a)) &&
        Number.isFinite(Number(b))
          ? Number(a) === Number(b)
          : a.toUpperCase() === b.toUpperCase();
      return {
        label: fields[key],
        local: a,
        federal: b,
        diff: !!(inventory && bts && (a || b) && !equal),
      };
    },
  );
  return {
    id,
    error: "",
    result: {
      id,
      checked: new Date().toISOString(),
      rows,
      bts,
      hasLocal: !!inventory,
      localStatus:
        local.status === "rejected"
          ? "Local database unavailable"
          : inventory
            ? "Local record found"
            : "No local record",
      federalStatus:
        remote.status === "rejected"
          ? "BTS unavailable"
          : bts
            ? "BTS record found"
            : federal.length
              ? "Multiple BTS matches. Review separately."
              : "No BTS match",
      forms: forms.status === "fulfilled" ? forms.value : null,
    },
  };
}

export default function Sync() {
  const { id, result, error } = useLoaderData<typeof loader>();
  const [notice, setNotice] = useState("");
  const busy = useNavigation().state !== "idle";
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:p-6">
      <h2 className="text-2xl font-semibold">Compare crossing records</h2>
      <p className="text-sm text-muted-foreground">
        Compare the demo inventory with the US DOT railroad grade crossings
        layer. Differences need review. Saving a snapshot only updates this
        browser.
      </p>
      <Form key={id} onSubmit={() => setNotice("")} className="flex gap-2">
        <Input
          name="id"
          defaultValue={id}
          aria-label="DOT number"
          placeholder="522401S"
          required
          maxLength={7}
        />
        <Button disabled={busy}>{busy ? "Checking…" : "Check now"}</Button>
      </Form>
      {error && <p role="alert">{error}</p>}
      {!result ? (
        <Link className="underline" to="/fra">
          Search the federal inventory
        </Link>
      ) : (
        <>
          <h3 className="text-xl font-semibold">
            {id} · {result.localStatus} · {result.federalStatus}
          </h3>
          <div className="rounded-lg border p-4 text-sm">
            <a
              className="underline"
              href="https://data.transportation.gov/d/xp92-5xme"
            >
              FRA Form 71 source
            </a>
            {result.forms === null ? (
              <p>Form 71 unavailable. Retry to refresh.</p>
            ) : result.forms.length ? (
              result.forms.map((f, i) => (
                <p key={i}>
                  {f.operatingrailroadcode} · {f.reportstatus} · Revision{" "}
                  {f.revisiondate.slice(0, 10) || "unknown"}
                </p>
              ))
            ) : (
              <p>No matching form.</p>
            )}
          </div>
          {result.bts && result.hasLocal && (
            <p>{result.rows.filter((r) => r.diff).length} fields differ</p>
          )}
          <table className="w-full table-fixed text-left text-sm [overflow-wrap:anywhere]">
            <thead>
              <tr>
                {["Field", "Demo", "US DOT · BTS"].map((l) => (
                  <th key={l} className="p-2">
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr
                  key={r.label}
                  className={
                    "border-t " + (r.diff ? "bg-amber-100 text-amber-950" : "")
                  }
                >
                  <th className="p-2 font-medium">
                    {r.label}
                    {r.diff && " ≠"}
                  </th>
                  <td className="p-2">{r.local || "—"}</td>
                  <td className="p-2">{r.federal || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-2">
            {result.bts && (
              <Button
                onClick={async () => {
                  try {
                    await set("snapshot:" + id, result, records());
                    setNotice(
                      "Snapshot saved in Field collection on this device.",
                    );
                  } catch {
                    setNotice("Storage unavailable. Export a copy instead.");
                  }
                }}
              >
                Save snapshot
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => downloadJson("comparison-" + id, result)}
            >
              Export JSON
            </Button>
            {result.hasLocal && (
              <Button variant="outline" asChild>
                <Link to={"/crossings/" + id}>Local details</Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link to={"/field-collection?id=" + id}>Field notes</Link>
            </Button>
          </div>
          <p role="status">{notice}</p>
        </>
      )}
    </div>
  );
}
