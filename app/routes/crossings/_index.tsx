// app/routes/crossings/_index.tsx
import { useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { RailroadCrossingsTable } from "~/components/crossingDataTable";
import { db } from "~/lib/db";
import { railroadCrossings } from "~/db/schema";
import { desc, asc, and, or, ilike, count, getTableColumns, type SQL } from "drizzle-orm";

// Loader function to fetch crossing data with pagination and sorting
export async function loader({ request }: LoaderFunctionArgs) {
  try {
    // Get URL parameters for pagination and sorting
    const url = new URL(request.url);
    const pageIndex = parseInt(url.searchParams.get("page") || "0");
    const pageSize = parseInt(url.searchParams.get("size") || "10");
    const sortField = url.searchParams.get("sort") || "revision_date";
    const sortDirection = url.searchParams.get("order") || "desc";

    // Get search/filter parameters if present
    const searchTerm = url.searchParams.get("search") || "";
    const typeFilter = url.searchParams.get("type") || "all";
    const statusFilter = url.searchParams.get("status") || "all";

    // Calculate offset for pagination
    const offset = pageIndex * pageSize;

    // Build query for filtered results
    const filters: (SQL | undefined)[] = [];

    // Add search filter if present
    if (searchTerm) {
      filters.push(
        or(
          ilike(railroadCrossings.crossing_id, `%${searchTerm}%`),
          ilike(railroadCrossings.street, `%${searchTerm}%`),
          ilike(railroadCrossings.highway_name, `%${searchTerm}%`),
          ilike(railroadCrossings.city_name, `%${searchTerm}%`),
          ilike(railroadCrossings.state_name, `%${searchTerm}%`)
        )
      );
    }

    // Add type filter if present and not 'all'
    if (typeFilter && typeFilter !== "all") {
      filters.push(
        ilike(railroadCrossings.crossing_type, `%${typeFilter}%`)
      );
    }

    // Add status filter if present and not 'all'
    if (statusFilter && statusFilter !== "all") {
      // Map the status names to DB values
      let statusValue = "";
      if (statusFilter === "Compliant") statusValue = "active";
      else if (statusFilter === "Non-Compliant") statusValue = "inactive";
      else if (statusFilter === "Pending Review") statusValue = "pending";

      if (statusValue) {
        filters.push(
          ilike(railroadCrossings.report_status, statusValue)
        );
      }
    }

    const where = and(...filters);
    const [{ totalCount }] = await db.select({ totalCount: count() })
      .from(railroadCrossings).where(where);

    const columns = getTableColumns(railroadCrossings);
    const sortColumn = Object.hasOwn(columns, sortField)
      ? columns[sortField as keyof typeof columns]
      : columns.revision_date;
    const rows = await db.select().from(railroadCrossings)
      .where(where)
      .orderBy(sortDirection === "asc" ? asc(sortColumn) : desc(sortColumn))
      .limit(pageSize)
      .offset(offset);

    const crossings = rows.map(row => ({
      ...row,
      latitude: row.latitude === null ? null : Number(row.latitude),
      longitude: row.longitude === null ? null : Number(row.longitude),
    }));
    return {
      crossings,
      totalCount,
      pageIndex,
      pageSize,
      pageCount: Math.ceil(totalCount / pageSize),
      success: true,
    };
  } catch (error) {
    console.error("Error fetching crossings:", error);
    return {
      crossings: [],
      totalCount: 0,
      pageIndex: 0,
      pageSize: 10,
      pageCount: 0,
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Crossings page component that uses the data from the loader
export default function CrossingsPage() {
  const {
    crossings,
    success,
    error,
    totalCount,
    pageIndex,
    pageSize,
    pageCount,
  } = useLoaderData<typeof loader>();

  // If loading failed, show error
  if (!success) {
    return (
      <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
        <div className="bg-destructive/10 p-4 rounded-md text-destructive">
          <h2 className="text-lg font-bold">Error Loading Crossings</h2>
          <p>
            {error || "An unknown error occurred while loading crossing data."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Crossings</h2>
          <p className="text-muted-foreground">
            Manage Railroad crossing inventory data
          </p>
        </div>
      </div>

      <RailroadCrossingsTable
        data={crossings}
        pagination={{
          pageIndex,
          pageSize,
          pageCount,
          onPageChange: (page) => {
            // Update URL with new page number
            const url = new URL(window.location.href);
            url.searchParams.set("page", page.toString());
            window.history.pushState({}, "", url.toString());
            // Reload the page with the new URL
            window.location.reload();
          },
          onPageSizeChange: (size) => {
            // Update URL with new page size
            const url = new URL(window.location.href);
            url.searchParams.set("size", size.toString());
            url.searchParams.set("page", "0"); // Reset to first page
            window.history.pushState({}, "", url.toString());
            // Reload the page with the new URL
            window.location.reload();
          },
        }}
      />
    </div>
  );
}
