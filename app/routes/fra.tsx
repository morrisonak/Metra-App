import {
  Form,
  Link,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
} from "react-router";
import { queryFederal, crossingId } from "~/lib/federal.server";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const choices = {
  crossing: "DOT number",
  railroad: "Railroad code",
  state: "State abbreviation",
  county: "County name",
  public: "All public crossings",
  private: "All private crossings",
};
export async function loader({ request }: LoaderFunctionArgs) {
  const p = new URL(request.url).searchParams;
  const type = p.get("type") ?? "crossing",
    q = p.get("q")?.trim() ?? "",
    offset = Number(p.get("offset") ?? 0);
  const initial = { type, q, offset, rows: [], more: false, error: "" };
  if (!p.has("type") && !q) return initial;
  if (type === "crossing" && !crossingId.safeParse(q).success)
    return {
      ...initial,
      error: "Enter a seven-character DOT number, such as 522401S.",
    };
  if (!["public", "private"].includes(type) && !q)
    return { ...initial, error: "Enter a search value." };
  try {
    return { ...initial, ...(await queryFederal(type, q, offset)) };
  } catch {
    return {
      ...initial,
      error:
        "Unable to retrieve the federal inventory. Check the search and retry.",
    };
  }
}
export default function Federal() {
  const { type, q, offset, rows, more, error } = useLoaderData<typeof loader>();
  const busy = useNavigation().state !== "idle";
  const page = (start: number) =>
    "?" + new URLSearchParams({ type, q, offset: String(start) });
  return (
    <div className="space-y-5 p-4 md:p-6">
      <h2 className="text-2xl font-semibold">Federal crossing inventory</h2>
      <p className="text-sm text-muted-foreground">
        Search the US DOT Bureau of Transportation Statistics railroad grade
        crossing layer. Choose a record to check FRA Form 71 and compare the
        demo inventory.
      </p>
      <Form key={type + q} className="flex flex-wrap gap-2">
        <select
          className="rounded-md border bg-background px-3 py-2"
          name="type"
          aria-label="Search by"
          defaultValue={type}
        >
          {Object.entries(choices).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <Input
          className="max-w-sm"
          name="q"
          defaultValue={q}
          maxLength={60}
          aria-label="Search value"
          placeholder="522401S, NIRC, IL or Cook"
        />
        <Button disabled={busy}>{busy ? "Searching…" : "Search"}</Button>
      </Form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !rows.length ? (
        <p>
          {q || type !== "crossing" ? "No matching federal records. " : ""}
          <Link className="underline" to="?type=crossing&q=522401S">
            Try Western Ave · 522401S
          </Link>
        </p>
      ) : (
        <>
          <p className="text-sm">
            {offset + 1}–{offset + rows.length} · Select a crossing to compare
          </p>
          <ul className="divide-y rounded-xl border">
            {rows.map((r, i) => (
              <li key={i}>
                <Link
                  className="block p-4 hover:bg-muted"
                  to={"/sync?id=" + r.CrossingID}
                >
                  <strong>
                    {r.CrossingID} · {r.STREET || "Unnamed crossing"}
                  </strong>
                  <div className="text-sm text-muted-foreground">
                    {[
                      r.CITYNAME,
                      r.StateAbbreviation,
                      r.RailroadCode,
                      r.CrossingPosition,
                      r.WDCODE,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="flex gap-4">
        {offset > 0 && (
          <Link to={page(Math.max(0, offset - 10))}>← Previous</Link>
        )}
        {more && <Link to={page(offset + 10)}>Next →</Link>}
      </div>
    </div>
  );
}
