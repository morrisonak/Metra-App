import { useLoaderData } from "react-router";
import { ChartAreaInteractive } from "~/components/chart-area-interactive";
import { InspectionDataTable, inspectionSchema } from "~/components/data-table";
import { db } from "~/lib/db";
import { sql } from "drizzle-orm";

export async function loader() {
  try {
    // This demo is a historical snapshot. Include zero-activity days and keep
    // calendar dates as text so the browser cannot shift them across time zones.
    const [daily, recent] = await Promise.all([
      db.execute(sql`
        WITH latest AS (
          SELECT max(inspection_date) AS day FROM inspections
          WHERE inspection_date <= CURRENT_DATE
        ), days AS (
          SELECT latest.day - offset_days AS day
          FROM latest CROSS JOIN generate_series(0, 89) AS offset_days
          WHERE latest.day IS NOT NULL
        )
        SELECT to_char(days.day, 'YYYY-MM-DD') AS date,
          count(*) FILTER (WHERE lower(i.staff_type) = 'management') AS management,
          count(*) FILTER (WHERE lower(i.staff_type) = 'represented') AS represented
        FROM days LEFT JOIN inspections i ON i.inspection_date = days.day
        GROUP BY days.day ORDER BY days.day
      `),
      db.execute(sql`
        SELECT i.id, i.crossing_id, to_char(i.inspection_date, 'YYYY-MM-DD') AS inspection_date,
          i.staff_type, i.inspector_name,
          COALESCE(rc.street, rc.highway_name, 'Unnamed') AS crossing_name,
          rc.city_name AS city, rc.state_name AS state
        FROM inspections i
        LEFT JOIN railroad_crossings rc ON i.crossing_id = rc.crossing_id
        WHERE i.inspection_date <= CURRENT_DATE
        ORDER BY i.inspection_date DESC, i.created_at DESC, i.id DESC
        LIMIT 50
      `),
    ]);

    return {
      chartData: daily.rows.map(row => ({
        date: String(row.date),
        management: Number(row.management),
        represented: Number(row.represented),
      })),
      inspectionData: inspectionSchema.array().parse(recent.rows),
    };
  } catch (error) {
    console.error("Unable to load inspection data", error);
    return null;
  }
}

export default function DashboardPage() {
  const data = useLoaderData<typeof loader>();
  if (!data) {
    return (
      <div role="alert" className="p-6">
        Inspection records could not be loaded. <a href="/" className="underline">Try again</a>
      </div>
    );
  }
  if (!data.chartData.length) {
    return <p className="p-6">No inspection records are available yet.</p>;
  }
  return (
    <div className="flex flex-col gap-5 py-5">
      <ChartAreaInteractive chartData={data.chartData} />
      <InspectionDataTable data={data.inspectionData} />
    </div>
  );
}
