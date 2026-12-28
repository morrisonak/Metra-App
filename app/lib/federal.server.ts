import { z } from "zod";

export const crossingId = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}[A-Z]$/);
const endpoint =
  "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_Railroad_Grade_Crossings/FeatureServer/0/query";
const field = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((v) => String(v ?? "").trim());
const record = z.object({
  CrossingID: crossingId,
  STREET: field,
  CITYNAME: field,
  StateAbbreviation: field,
  COUNTYNAME: field,
  RailroadCode: field,
  RailroadSubdivision: field,
  RailroadMilepostNumber: field,
  CrossingType: field,
  CrossingPosition: field,
  WDCODE: field,
  LATITUDE: field,
  Longitude: field,
  NumberOfMainTracks: field,
  MaximumTimetableSpeed: field,
  WhistleBan: field,
  AnnualAverageDailyTrafficCount: field,
  AnnualAverageDailyTrafficYear: field,
});
export type FederalRecord = z.infer<typeof record>;
const responseSchema = z.object({
  features: z.array(z.object({ attributes: record })),
  exceededTransferLimit: z.boolean().optional(),
});
export const filters = {
  crossing: "CrossingID",
  railroad: "RailroadCode",
  county: "COUNTYNAME",
  state: "StateAbbreviation",
  public: "CrossingType",
  private: "CrossingType",
} as const;
export async function queryFederal(type: string, value: string, offset = 0) {
  if (!Object.hasOwn(filters, type)) throw new Error("Unknown search type");
  const column = filters[type as keyof typeof filters];
  const term =
    type === "public"
      ? "Public"
      : type === "private"
        ? "Private"
        : value.trim().toUpperCase();
  if (
    !/^[A-Z0-9 .'-]{1,60}$/i.test(term) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > 500000
  )
    throw new Error("Invalid search");
  if (type === "crossing") crossingId.parse(term);
  const params = new URLSearchParams({
    f: "json",
    where: column + "='" + term.replaceAll("'", "''") + "'",
    returnGeometry: "false",
    outFields: Object.keys(record.shape).join(","),
    orderByFields: "CrossingID,OBJECTID",
    resultOffset: String(offset),
    resultRecordCount: "11",
  });
  const res = await fetch(endpoint + "?" + params, {
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error("Federal inventory unavailable");
  const data = responseSchema.parse(await res.json());
  return {
    rows: data.features.slice(0, 10).map((f) => f.attributes),
    more: data.features.length > 10,
  };
}

// Form 71 is supplemental. Keep the BTS comparison available during DOT outages.
export async function form71(id: string) {
  const params = new URLSearchParams({
    $select: "crossingid,revisiondate,reportstatus,operatingrailroadcode",
    crossingid: crossingId.parse(id),
  });
  const r = await fetch(
    "https://data.transportation.gov/resource/xp92-5xme.json?" +
      params.toString().replaceAll("%2C", ","),
    { signal: AbortSignal.timeout(6000) },
  );
  if (!r.ok) throw new Error("Form 71 unavailable");
  const rows = z
    .array(
      z.object({
        crossingid: crossingId,
        revisiondate: field,
        reportstatus: field,
        operatingrailroadcode: field,
      }),
    )
    .parse(await r.json());
  return rows.filter((row) => row.crossingid === id);
}
