import { useLoaderData } from "react-router";
import { and, asc, isNotNull } from "drizzle-orm";
import { CrossingMap } from "~/components/crossingMap";
import { db } from "~/lib/db";
import { railroadCrossings as c } from "~/db/schema";

export async function loader() {
  const rows = await db
    .select({
      id: c.crossing_id,
      name: c.street,
      highway: c.highway_name,
      city: c.city_name,
      latitude: c.latitude,
      longitude: c.longitude,
      type: c.crossing_type,
      device: c.wd_code,
    })
    .from(c)
    .where(and(isNotNull(c.latitude), isNotNull(c.longitude)))
    .orderBy(asc(c.crossing_id));
  return rows
    .map((r) => ({
      id: r.id,
      name: r.name || r.highway || "Unnamed crossing",
      city: r.city || "",
      type: r.type || "Unrecorded",
      device: r.device || "Unrecorded",
      lat: Number(r.latitude),
      lng: Number(r.longitude),
    }))
    .filter(
      (r) =>
        Math.abs(r.lat) <= 90 &&
        Math.abs(r.lng) <= 180 &&
        (r.lat !== 0 || r.lng !== 0),
    );
}

export type MapCrossing = Awaited<ReturnType<typeof loader>>[number];

export default function MapPage() {
  const crossings = useLoaderData<typeof loader>();
  return (
    <div className="space-y-4 p-4 md:p-6">
      <h2 className="text-2xl font-semibold">Crossing map</h2>
      <CrossingMap loadedCrossings={crossings} />
    </div>
  );
}
