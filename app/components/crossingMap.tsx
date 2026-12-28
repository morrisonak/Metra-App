import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import type { MapCrossing } from "~/routes/map";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import "leaflet/dist/leaflet.css";

const empty: MapCrossing[] = [];
const colors: Record<string, string> = {
  Public: "#0f766e",
  Private: "#b45309",
};
function Filter({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      aria-label={label}
      className="h-10 min-w-0 rounded-md border bg-background px-2 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {[...new Set(values)].sort().map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
export function CrossingMap({
  loadedCrossings = empty,
  centerCoordinates,
  zoom = 14,
}: {
  loadedCrossings?: MapCrossing[];
  centerCoordinates?: [number, number];
  zoom?: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [device, setDevice] = useState("");
  const [tileError, setTileError] = useState(false);
  const [lng, lat] = centerCoordinates ?? [];
  const visible = useMemo(
    () =>
      loadedCrossings.filter(
        (c) =>
          (!type || type === c.type) &&
          (!device || device === c.device) &&
          [c.id, c.name, c.city].some((v) =>
            v.toLowerCase().includes(query.trim().toLowerCase()),
          ),
      ),
    [loadedCrossings, type, device, query],
  );

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;
    const el = container.current;
    if (!el) return;
    const start = window.setTimeout(() => {
      setTileError(false);
      void import("leaflet")
        .then((L) => {
          if (disposed) return;
          const map = L.map(el, { scrollWheelZoom: false, preferCanvas: true });
          const resize = new ResizeObserver(() => map.invalidateSize());
          resize.observe(el);
          cleanup = () => {
            resize.disconnect();
            map.remove();
          };
          const tiles = L.tileLayer(
            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
              maxZoom: 19,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            },
          ).addTo(map);
          tiles.on("tileerror", () => {
            if (!disposed) setTileError(true);
          });
          if (lat !== undefined && lng !== undefined) {
            map.setView([lat, lng], zoom);
            L.circleMarker([lat, lng], {
              color: "#0f766e",
              fillOpacity: 0.85,
            }).addTo(map);
            return;
          }
          if (!visible.length) {
            map.setView([41.88, -87.63], 9);
            return;
          }
          map.fitBounds(
            visible.map((c) => [c.lat, c.lng] as [number, number]),
            { padding: [22, 22], maxZoom: 16 },
          );
          const markers = visible.map((c) => {
            const marker = L.circleMarker([c.lat, c.lng], {
              radius: 6,
              color: "white",
              weight: 1.5,
              fillColor: colors[c.type] ?? "#475569",
              fillOpacity: 0.95,
            }).addTo(map);
            marker.bindPopup(() => {
              const box = document.createElement("div");
              const title = document.createElement("strong");
              title.textContent = c.name + " · " + c.id;
              const detail = document.createElement("div");
              detail.textContent = [c.city, c.type, c.device]
                .filter(Boolean)
                .join(" · ");
              const link = document.createElement("a");
              link.href = "/crossings/" + encodeURIComponent(c.id);
              link.textContent = "Open crossing →";
              box.append(title, detail, link);
              return box;
            });
            return marker;
          });
          if (markers.length === 1) markers[0].openPopup();
        })
        .catch(() => {
          if (!disposed) setTileError(true);
        });
    }, 200);
    return () => {
      disposed = true;
      window.clearTimeout(start);
      cleanup?.();
    };
  }, [visible, lat, lng, zoom]);

  return (
    <div
      className={centerCoordinates ? "relative h-full" : "relative space-y-3"}
    >
      {!centerCoordinates && (
        <>
          <div className="grid gap-2 md:grid-cols-[2fr_1fr_1.5fr_auto]">
            <Input
              type="search"
              aria-label="Search map"
              placeholder="DOT number, street or city"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Filter
              label="All crossing types"
              values={loadedCrossings.map((c) => c.type)}
              value={type}
              onChange={setType}
            />
            <Filter
              label="All warning devices"
              values={loadedCrossings.map((c) => c.device)}
              value={device}
              onChange={setDevice}
            />
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setType("");
                setDevice("");
              }}
            >
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <strong aria-live="polite">
              {visible.length} of {loadedCrossings.length} mapped crossings
            </strong>
            {["Public", "Private", "Unrecorded"].map((t) => (
              <span className="flex items-center gap-1" key={t}>
                <span
                  className="size-3 rounded-full"
                  style={{ background: colors[t] ?? "#475569" }}
                />
                {t}
              </span>
            ))}
          </div>
        </>
      )}
      <div
        ref={container}
        aria-label="Railroad crossings"
        className={
          "isolate z-0 rounded-xl border " +
          (centerCoordinates ? "h-full" : "h-[54vh] min-h-72")
        }
      />
      {tileError && (
        <p
          role="status"
          className="absolute bottom-6 left-3 rounded bg-background px-2 text-sm"
        >
          Some map tiles could not load.
        </p>
      )}
      {!centerCoordinates && (
        <div className="max-h-72 overflow-auto divide-y">
          {!visible.length && <p>No matching crossings. Try another filter.</p>}
          {visible.map((c) => (
            <Link
              className="flex flex-wrap justify-between gap-1 py-3 text-sm hover:underline"
              key={c.id}
              to={"/crossings/" + encodeURIComponent(c.id)}
            >
              <strong>
                {c.id} · {c.name}
              </strong>
              <span>
                {c.city} · {c.device}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
