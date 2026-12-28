# Crossing Ledger

An independent railroad crossing inventory demo built for a proposal responding to Metra RFP 160370. [Read the project story](https://morrisonj.com/writing/metra) or [open the live demo](https://metra-app.vercel.app).

![Inspection dashboard with date ranges and recent records](docs/overview.jpg)

## Try a crossing review

1. On the dashboard, switch between 7, 30 and 90 days. Each window ends on the latest inspection in the demo dataset.
2. Search for **522401S** in Crossings or on the map. Open Western Avenue and check its inspection history.
3. Choose **Compare FRA** to compare the demo with the [US DOT railroad grade crossing layer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_Railroad_Grade_Crossings/FeatureServer/0). The [FRA Form 71 inventory](https://data.transportation.gov/d/xp92-5xme) supplies a separate revision and publication check. Either service may be temporarily unavailable.
4. Save a comparison snapshot or open **Field notes** to record observations, coordinates and up to three photos. Under **Field Collection**, open **Saved** to export a record as JSON.

The demo uses historical and sample records. Reports and inspection data are for demonstration only. Do not use them for operational or safety decisions.

## Data and connectivity

Field notes, photos and snapshots stay in IndexedDB in the current browser profile and site. Export a copy before clearing site data or switching devices. Avoid sensitive information. You can save notes offline while the page remains open. Reloading the app, loading map tiles and checking federal data require connectivity.

Comparisons are read-only. Saving a snapshot or field note leaves the shared inventory and federal records unchanged. The map uses Leaflet with [OpenStreetMap](https://www.openstreetmap.org/copyright) tiles and displays crossings with usable coordinates.

## Run locally

Use Node.js 20+, Bun 1.2+ and a dedicated Neon development database. React Router serves the app and Drizzle handles database queries. No map or federal API token is required for these views.

```bash
bun install --frozen-lockfile
cp .env.example .env
```

Set DATABASE_URL in .env to the development database. Apply the schema to that database and start the local server.

```bash
bunx drizzle-kit push
bun run dev
```

Open [localhost:5173](http://localhost:5173). A new schema starts empty. The walkthrough assumes a populated demo database.

## Verify and build

```bash
bun run typecheck
bun run build
npm start
```

## License

MIT
