import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export interface FieldRecord {
  key: string;
  id: string;
  saved: string;
  fields: Record<string, string>;
  photos: string[];
}

const options = {
  type: ["Public", "Private", "Pedestrian"],
  device: [
    "Gates",
    "Flashing lights",
    "Passive",
    "No signs or signals",
    "Other",
  ],
  surface: ["Asphalt", "Concrete", "Timber", "Rubber", "Gravel", "Other"],
  roadType: [
    "City street",
    "County road",
    "State highway",
    "Federal highway",
    "Private road",
  ],
};
function photoData(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function CrossingFieldForm({
  initial,
  save,
}: {
  initial: FieldRecord;
  save: (record: FieldRecord) => Promise<void>;
}) {
  const [values, setValues] = useState(initial.fields);
  const [photos, setPhotos] = useState(initial.photos);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  function change(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }
  function input(key: string, label: string, numeric = false) {
    return (
      <label className="grid gap-1 text-sm" key={key}>
        {label}
        <Input
          value={values[key] ?? ""}
          onChange={(e) => change(key, e.target.value)}
          type={numeric ? "number" : "text"}
          min={numeric ? 0 : undefined}
          maxLength={120}
        />
      </label>
    );
  }
  function select(key: keyof typeof options, label: string) {
    return (
      <label className="grid gap-1 text-sm">
        {label}
        <select
          className="h-10 rounded-md border bg-background px-2"
          value={values[key] ?? ""}
          onChange={(e) => change(key, e.target.value)}
        >
          <option value="">Not recorded</option>
          {options[key].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  function locate() {
    if (!navigator.geolocation) {
      setMessage("Location unavailable. Enter coordinates manually.");
      return;
    }
    setBusy(true);
    setMessage("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setValues((v) => ({
          ...v,
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        }));
        setBusy(false);
        setMessage("Coordinates captured. Check them before saving.");
      },
      () => {
        setBusy(false);
        setMessage("Could not get location. Enter coordinates manually.");
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  }
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const id = values.dot.trim().toUpperCase();
        if (!/^[A-Z0-9]{6}[A-Z]$/.test(id)) {
          setMessage("Enter a valid DOT number.");
          return;
        }
        if (Boolean(values.latitude) !== Boolean(values.longitude)) {
          setMessage("Enter both coordinates or leave both empty.");
          return;
        }
        setBusy(true);
        try {
          await save({
            key: initial.key || "note:" + crypto.randomUUID(),
            id,
            fields: { ...values, dot: id },
            photos,
            saved: new Date().toISOString(),
          });
        } catch {
          setMessage("Save failed. Check storage space and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            DOT number (required)
            <Input
              placeholder="522401S"
              autoCapitalize="characters"
              required
              maxLength={7}
              value={values.dot}
              onChange={(e) => change("dot", e.target.value.toUpperCase())}
            />
          </label>
          {input("street", "Crossing name or street")}
          {input("city", "City")}
          {input("county", "County")}
          {input("state", "State")}
          {input("inspector", "Observer")}
          {(["latitude", "longitude"] as const).map((k) => (
            <label key={k} className="grid gap-1 text-sm capitalize">
              {k}
              <Input
                type="number"
                step="any"
                min={k === "latitude" ? -90 : -180}
                max={k === "latitude" ? 90 : 180}
                value={values[k] ?? ""}
                onChange={(e) => change(k, e.target.value)}
              />
            </label>
          ))}
        </div>
        <Button type="button" variant="outline" onClick={locate}>
          Use current location
        </Button>
        <div className="grid gap-4 sm:grid-cols-2">
          {select("type", "Crossing type")}
          {select("device", "Warning devices")}
        </div>
        <details className="rounded-lg border p-4">
          <summary className="cursor-pointer font-medium">
            Roadway and railroad details
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {input("road", "Roadway")}
            {select("roadType", "Roadway type")}
            {select("surface", "Surface")}
            {input("speed", "Posted speed (mph)", true)}
            {input("aadt", "Daily traffic", true)}
            {input("lanes", "Lanes", true)}
            {input("railroad", "Railroad")}
            {input("subdivision", "Subdivision")}
            {input("tracks", "Tracks", true)}
            {input("trains", "Trains per day", true)}
            {input("trainSpeed", "Max train speed (mph)", true)}
          </div>
        </details>
        <details className="rounded-lg border p-4">
          <summary className="cursor-pointer font-medium">
            Condition observations
          </summary>
          {[
            "Signs",
            "Pavement markings",
            "Signals",
            "Gates",
            "Surface",
            "Visibility",
          ].map((k) => (
            <label
              className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              key={k}
            >
              {k}
              <select
                className="rounded border bg-background p-2"
                value={values[k] ?? ""}
                onChange={(e) => change(k, e.target.value)}
              >
                <option value="">Not observed</option>
                <option>No issue observed</option>
                <option>Needs review</option>
                <option>Not applicable</option>
              </select>
            </label>
          ))}
        </details>
        <label className="grid gap-2 text-sm">
          Field notes
          <Textarea
            value={values.notes ?? ""}
            onChange={(e) => change("notes", e.target.value)}
            rows={4}
          />
        </label>
        <label className="grid gap-2 text-sm">
          Photos · up to 3 JPEG, PNG or WebP files, 5 MB each
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (
                files.length + photos.length > 3 ||
                files.some(
                  (f) =>
                    f.size > 5000000 ||
                    !/^image\/(jpeg|png|webp)$/.test(f.type),
                )
              ) {
                setMessage("Check photo format, size and count.");
                return;
              }
              setBusy(true);
              try {
                setPhotos([
                  ...photos,
                  ...(await Promise.all(files.map(photoData))),
                ]);
                setMessage("");
              } catch {
                setMessage("Unable to read photo.");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {photos.map((src, i) => (
            <div key={i}>
              <img
                className="size-24 rounded object-cover"
                src={src}
                alt={"Observation " + (i + 1)}
              />
              <Button
                variant="ghost"
                type="button"
                onClick={() => setPhotos(photos.filter((_, j) => i !== j))}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </fieldset>
      <p role="status" className="text-sm">
        {message}
      </p>
      <Button className="w-full" disabled={busy}>
        {initial.key ? "Update record" : "Save on this device"}
      </Button>
    </form>
  );
}
