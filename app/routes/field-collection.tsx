import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { entries, set, del } from "idb-keyval";
import {
  CrossingFieldForm,
  type FieldRecord,
} from "~/components/crossingFieldForm";
import { records, downloadJson } from "~/lib/local-records";
import { Button } from "~/components/ui/button";
import type { loader as comparisonLoader } from "./sync";

type Snapshot = NonNullable<
  Awaited<ReturnType<typeof comparisonLoader>>["result"]
>;
type Saved = FieldRecord | Snapshot;
function blank(id = ""): FieldRecord {
  return { key: "", id, saved: "", fields: { dot: id }, photos: [] };
}
export default function Collection() {
  const [params] = useSearchParams();
  const [draft, setDraft] = useState(() =>
    blank(params.get("id")?.toUpperCase() ?? ""),
  );
  const [revision, resetForm] = useState(0);
  const [items, setItems] = useState<[string, Saved][]>([]);
  const [message, setMessage] = useState("");
  const [show, setShow] = useState(params.has("saved"));
  const [offline, setOffline] = useState(false);
  async function refresh() {
    try {
      const rows = await entries<string, Saved>(records());
      const time = (r: Saved) => ("saved" in r ? r.saved : r.checked);
      setItems(rows.sort((a, b) => time(b[1]).localeCompare(time(a[1]))));
    } catch {
      setMessage(
        "Device storage is unavailable. Enable site storage before saving.",
      );
    }
  }
  useEffect(() => {
    void refresh();
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6">
      <h2 className="text-2xl font-semibold">Field collection</h2>
      <p className="text-sm text-muted-foreground">
        Demo only. Notes, photos and snapshots stay in this browser. Export a
        copy before clearing site data. Avoid sensitive information.
      </p>
      {offline && (
        <p role="status">
          Offline · Keep this page open. You can still save and export.
        </p>
      )}
      <div className="flex gap-2">
        <Button
          variant={show ? "outline" : "default"}
          onClick={() => setShow(false)}
        >
          {draft.key ? "Edit note" : "New note"}
        </Button>
        <Button
          variant={show ? "default" : "outline"}
          onClick={() => setShow(true)}
        >
          Saved ({items.length})
        </Button>
      </div>
      <p role="status">{message}</p>
      <div hidden={show} className="rounded-xl border bg-card p-4">
        <CrossingFieldForm
          key={revision}
          initial={draft}
          save={async (record) => {
            await set(record.key, record, records());
            setDraft(blank());
            resetForm((r) => r + 1);
            setShow(true);
            setMessage("Saved " + record.id + " on this device.");
            window.scrollTo(0, 0);
            await refresh();
          }}
        />
      </div>
      {show && (
        <div className="space-y-3">
          {!items.length && <p>No records saved yet.</p>}
          {items.map(([key, item]) => (
            <section key={key} className="space-y-3 rounded-lg border p-4">
              <h3 className="font-semibold">
                {item.id} ·{" "}
                {"fields" in item ? "Field note" : "Federal snapshot"}
              </h3>
              <p className="text-sm">
                {new Date(
                  "saved" in item ? item.saved : item.checked,
                ).toLocaleString()}
              </p>
              {"fields" in item ? (
                <p className="break-words">
                  {item.fields.street} · {item.photos.length}{" "}
                  {item.photos.length === 1 ? "photo" : "photos"}
                </p>
              ) : (
                <details>
                  <summary>Saved comparison</summary>
                  {item.rows.map((r) => (
                    <p key={r.label} className="text-sm">
                      {r.label} · {r.local || "—"} → {r.federal || "—"}
                    </p>
                  ))}
                </details>
              )}
              <div className="flex flex-wrap gap-2">
                {"fields" in item && (
                  <Button
                    onClick={() => {
                      if (
                        !confirm(
                          "Open this note and replace any unsaved form changes?",
                        )
                      )
                        return;
                      setDraft(item);
                      resetForm((r) => r + 1);
                      setShow(false);
                      setMessage("");
                      window.scrollTo(0, 0);
                    }}
                  >
                    Edit
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() =>
                    downloadJson(
                      item.id +
                        "-" +
                        ("saved" in item ? item.saved : item.checked).slice(
                          0,
                          10,
                        ),
                      item,
                    )
                  }
                >
                  Export
                </Button>
                {!offline && (
                  <Button variant="outline" asChild>
                    <Link to={"/sync?id=" + item.id}>Compare</Link>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  onClick={async () => {
                    if (!confirm("Delete this record from this browser?"))
                      return;
                    try {
                      await del(key, records());
                      if (draft.key === key) {
                        setDraft(blank());
                        resetForm((r) => r + 1);
                      }
                      setMessage("Deleted locally.");
                      await refresh();
                    } catch {
                      setMessage("Delete failed.");
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
