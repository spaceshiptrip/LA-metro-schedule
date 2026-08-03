# Data Contract

Phase 1 defines the initial static JSON contract used by the browser data client.

The deployed app loads `data/manifest.json` first using `cache: "no-cache"`. The manifest points to route and station catalogs plus route-specific compiled data files. Every file is validated with Zod before the UI uses it.

Current fixture files:

- `public/data/manifest.json`
- `public/data/catalog/routes.fixture.json`
- `public/data/catalog/stations.fixture.json`
- `public/data/routes/a-line/route.fixture.json`

These fixtures are intentionally tiny. Phase 4 and Phase 5 will replace them with generated GTFS output that follows the same shape.
