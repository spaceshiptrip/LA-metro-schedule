# LA Metro Serverless GTFS Query Application
## Exhaustive architecture, data pipeline, frontend, deployment, testing, and Codex implementation specification

**Status:** Implementation design  
**Prepared:** August 3, 2026  
**Primary implementation target:** Codex CLI working in a local Git repository  
**Initial route:** LA Metro A Line  
**Initial timetable reference:** LA Metro Line 801 timetable effective September 21, 2025  
**Primary hosting:** GitHub Pages  
**Primary automation:** GitHub Actions in a public GitHub repository  
**Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui  
**Primary schedule source:** LA Metro static rail GTFS  
**Optional live source:** Official, keyless, browser-compatible Metro real-time endpoint only after verification  
**Backup source:** PDF-derived normalized data maintained in Google Sheets and exported to static JSON  
**Infrastructure constraints:** No Cloudflare, no traditional server, no paid database, and no always-on process

---

# Implementation Status

Last updated during local implementation work on August 3, 2026.

This section records what has actually been implemented in the repository so future Codex sessions and human contributors do not confuse the architecture plan with finished behavior.

## Current Git state and branches

- `main` has Phase 0 and the first Phase 1 / partial Phase 2 implementation committed and pushed.
- Commit `053c876` is named `working on phase 1 and phase 2`.
- The current active development branch is `phase-2-query-core`.
- The `phase-2-query-core` branch contains additional uncommitted Phase 2 query-core improvements described below.

## Completed: Phase 0 repository bootstrap

Phase 0 is complete.

Implemented:

- Vite React TypeScript application scaffold.
- Tailwind CSS v4 integration through the Vite plugin.
- shadcn/ui metadata in `components.json`.
- Strict TypeScript project references:
  - `tsconfig.json`;
  - `tsconfig.app.json`;
  - `tsconfig.node.json`.
- ESLint flat config.
- Vitest config using `jsdom`.
- Basic React app shell with hash routing for GitHub Pages compatibility.
- Routes:
  - home/search page;
  - diagnostics page;
  - about page;
  - not-found page.
- GitHub Actions workflows:
  - CI workflow;
  - GitHub Pages deploy workflow;
  - placeholder GTFS refresh workflow;
  - placeholder PDF backup refresh workflow.
- Dependabot config.
- `.gitignore`, `.editorconfig`, `.nvmrc`, `README.md`, and `pyproject.toml`.
- Placeholder Python entry points for future GTFS and PDF pipelines:
  - `scripts/gtfs/main.py`;
  - `scripts/pdf/main.py`.
- Public static directories and fixture directories.
- Local Node version guidance through `.nvmrc` set to Node 22, matching GitHub Actions.

Validation performed:

```bash
npm run check
```

The Phase 0 scaffold passed lint, typecheck, unit tests, and production build.

## Completed: Phase 1 data contracts and fixture data

Phase 1 is functionally complete for the current static-app architecture.

Implemented:

- TypeScript domain types for:
  - service dates;
  - data sources;
  - service date ranges;
  - routes;
  - manifest route entries;
  - station catalogs;
  - route catalogs;
  - service categories;
  - stop times;
  - trips;
  - compiled route data.
- Zod schemas for:
  - manifest JSON;
  - route catalog JSON;
  - station catalog JSON;
  - compiled route JSON.
- Runtime validation of downloaded static JSON.
- Static data client in `src/lib/api/static-data-client.ts`.
- Base-path-safe data URL resolution using `import.meta.env.BASE_URL`, so GitHub Pages project URLs work.
- Manifest fetch uses `cache: "no-cache"` so the browser can detect newly generated data.
- Fixture static data under `public/data`.
- Diagnostics page now loads the manifest, route catalog, and station catalog through the real static data client.
- Diagnostics page displays:
  - app version;
  - Vite base path;
  - dataset ID;
  - generation timestamp;
  - schedule source label;
  - coverage range;
  - route count;
  - station count;
  - real-time provider status.
- Tests for:
  - manifest schema accepts the fixture manifest;
  - manifest schema rejects invalid data;
  - route schema accepts the fixture route data;
  - station schema accepts the fixture station catalog;
  - static data URL resolution under a non-root base path;
  - static data client wraps schema failures in a domain-specific error.

Important caveat:

- The current JSON files in `public/data` are intentionally tiny fixture data.
- They were manually authored for development and testing.
- They are not complete LA Metro data.
- They are not parsed from the PDF.
- They are not downloaded from the Metro GTFS API or GTFS ZIP.
- They currently include only a small set of stations and trips sufficient to prove the browser loading, validation, diagnostics, and query flow.

This caveat must remain visible in implementation discussions until Phase 4 and Phase 5 replace the fixtures with generated GTFS-derived data.

## In progress: Phase 2 query core

Phase 2 is partially implemented on `main` and further improved on the current `phase-2-query-core` branch.

Implemented before the current branch:

- Service time parsing from `HH:mm` to service seconds.
- Service time display formatting.
- Duration formatting.
- Basic service category detection from service date:
  - weekday;
  - Saturday;
  - Sunday/holiday.
- Basic direct-trip lookup for a station pair.
- Sorting by origin departure time.
- `maxResults` limiting.
- Result model containing:
  - route slug;
  - trip ID;
  - service date;
  - origin station key;
  - destination station key;
  - scheduled departure;
  - scheduled arrival;
  - duration;
  - direction label;
  - headsign/toward value;
  - real-time status;
  - static GTFS source label.

Additional work now implemented on `phase-2-query-core`:

- `serviceWindows` added to compiled route data so service can be evaluated by explicit active dates instead of only weekday/weekend category.
- Each compiled trip now carries exact `serviceDates` derived from GTFS calendar rules. Query logic filters trips by exact date rather than only broad weekday/Saturday/Sunday category, because real GTFS service IDs can represent arbitrary date sets.
- Structured query outcomes added:
  - `ok`;
  - `outside-coverage`;
  - `no-service-on-date`;
  - `same-station`;
  - `station-not-on-route`;
  - `no-direct-trip`;
  - `no-trip-after-time`.
- Coverage validation:
  - rejects dates before or after the route data coverage range.
- Active-service validation:
  - distinguishes a covered date with no active service from a date outside the data range.
- Station validation:
  - detects selected station keys that are not present in the compiled route data.
- Short-turn handling:
  - fixture data includes a trip that serves the origin but ends before the requested destination.
  - query logic excludes that trip from full origin-to-destination results.
- Stop availability handling:
  - stop times can include GTFS-style `pickupType` and `dropOffType` values.
  - query logic excludes a trip when the origin does not allow pickup or the destination does not allow drop-off.
  - fixture data includes a trip that reaches the requested destination station but marks drop-off unavailable.
- After-midnight handling:
  - fixture data includes service times greater than 24 hours.
  - tests confirm trips after midnight can be represented and queried using service seconds.
- UI empty-state messages now use the structured query outcome instead of a generic `No direct fixture trips found` message.

Tests currently cover:

- service time parsing;
- service time formatting;
- duration formatting;
- direct trip lookup;
- reverse-direction lookup;
- short-turn exclusion;
- unavailable pickup/drop-off exclusion;
- after-midnight service times;
- exact coverage start-date behavior;
- exact coverage end-date behavior;
- dates before coverage;
- outside-coverage dates;
- same-station searches;
- unknown station keys;
- covered but inactive service dates;
- no direct trip on active service date;
- no later trip after the selected time;
- Home page fixture search interaction;
- Home page result cards display service date, start station, end station, and collapsed stop details;
- Home page stale-result clearing when search criteria change;
- Home page URL update after submitted search;
- Home page shared URL restore and auto-search;
- schema acceptance for the expanded route fixture.

Validation performed after the Phase 2 branch changes:

```bash
npm run check
```

The branch passed lint, typecheck, unit tests, and production build.

## Current frontend behavior

The Home page is interactive, but it is still backed by fixture data.

Implemented:

- Origin station selector.
- Destination station selector.
- Swap button.
- Service date input.
- Earliest time input.
- Search button.
- Submitted searches update the hash URL with `from`, `to`, `date`, and `after` query parameters.
- Loading a hash URL with valid search parameters restores and runs that search after fixture data loads.
- Invalid URL parameters are ignored individually rather than crashing the page.
- Result cards.
- Result status text.
- Empty-state messages based on structured query reasons.
- Stale result clearing when search inputs change after a submitted query.

Result cards currently show:

- service date;
- route line letter/number;
- route mode label, currently derived from GTFS `route_type`;
- route long name;
- scheduled departure time;
- scheduled arrival time;
- start/origin station name and scheduled start time;
- end/destination station name and scheduled end time;
- duration;
- line and direction;
- terminal/headsign;
- scheduled badge;
- GTFS static badge.
- direct-trip or transfer-count badge;
- trip ID badge;
- line details block showing the segment route, mode, start/end stations, and segment times.
- collapsed stop details, expandable by the user, showing the matched origin-to-destination stop sequence with stop names and times.

The user explicitly requested that final/polished result cards show the start station and end station. That has been implemented in the current branch and is now also reflected in section 15.3.

The user also requested route line/number and transfer line details in result cards. The current app only supports direct trips, so no transfer options are fabricated. The result model now includes a `segments` array and `transferCount`. Direct trips emit one segment and `transferCount: 0`. Future itinerary routing can return multiple segments for bus, rail, Metrolink, Bee Line / Beeline, or other agencies without redesigning the card model.

Additional result-card information still needs UX polish:

- Estimated travel time should be labeled prominently. The current card displays duration, but it should be easier to scan as `Estimated travel time` or similar.
- Estimated arrival time should be labeled prominently as `ETA` or `Estimated arrival`. The scheduled arrival time is already present, but the UI should make clear that this is the arrival estimate for the selected trip.
- Until real-time is implemented, ETA means scheduled/static GTFS ETA. Once real-time data is verified and integrated, the card should distinguish scheduled ETA from live-adjusted ETA.

## Current visual asset decisions

The About page includes two user-provided images:

- `docs/logo.png`;
- `docs/vibemonkey.png`.

These are rendered as circular images using CSS, regardless of the source image aspect ratio.

The user also requested that later polish use official-style Metro line visuals. The design notes now require:

- line identifiers that match the visual style of `~/Downloads/lines.jpg` and `~/Downloads/rail.png`;
- route-colored rail icons;
- transparent icon backgrounds;
- no checkerboard or masked-background artifacts;
- review of current Metro brand/trademark rules before public launch.

This is a polish-phase requirement. It should not block Phase 2 query-core work or Phase 4/5 GTFS ingestion.

## Future scope captured from owner discussion

The owner wants the project to grow beyond A Line direct rail lookup after the static Metro rail MVP is solid.

Future transit-routing goals:

- Add Amtrak Pacific Surfliner schedule and itinerary support, starting with San Diego to Glendale, CA. Verify station coverage and service patterns and show any required connections.
- Once the query work is complete, add Glendale Beeline scheduled service. Route 3 is the minimum, starting with departures from JPL toward Glendale Galleria. Verify the scheduled feed, licensing, identifiers, and update cadence before expanding to other routes.
- Support trip planning to a destination and arrival/departure time, not only direct station-to-station rail lookup.
- Show a complete ordered itinerary with every segment needed to reach the destination.
- Include bus segments when they are part of the best route.
- Include rail segments and line changes/transfers when they are needed.
- Display transfer points clearly:
  - where to get off;
  - where to board next;
  - expected transfer wait;
  - route/line identifier for the next segment;
  - direction/headsign for the next segment.
- Keep the first implementation conservative:
  - scheduled itinerary planning first;
  - real-time overlays later;
  - no private API keys in browser code;
  - no server requirement unless the owner explicitly changes the architecture.

### Shareable real-time status

- Add a live status view after scheduled Route 3 queries work. Start with the next three predicted departures from JPL toward Glendale Galleria and show the last successful update. Label scheduled fallback times and show when live predictions are unavailable.
- Generate a copyable app URL that preserves the agency, route, boarding stop, direction, and date choice. For example, a proposed link is `/#/live?agency=glendale&route=03&stop=jpl_d&direction=SBgall&date=today`.
- Opening or refreshing the URL should fetch fresh predictions for the same selection without requiring users to enter the route again. Resolve `date=today` in the agency's local time on each load so a saved link can be reused.

#### Live arrivals for a specific trip

- For every supported service, let the user pick a specific train or bus trip from search results and choose the station or stop where they want to track its arrival. For example, select a particular Friday Pacific Surfliner train and track when it will reach Glendale.
- Use a fresh arrival prediction for that exact trip and stop as the primary ETA. Show when the prediction was last updated. If the provider has no fresh prediction, show “Live ETA unavailable” and label any displayed timetable time separately as scheduled.
- A saved trip link should preserve the agency, service date, trip identifier and target stop. Show the public train number when available. A link for a Friday train should still track that same trip when reopened on Friday. Before live predictions become available, show that status without substituting a different trip or stop.
- Verify live trip and stop matching for each provider. Reuse the same saved trip selection and live arrival ETA in the future Garmin app.

### Glendale Beeline real-time feed (verified December 3, 2026)

Glendale Beeline uses Umo IQ (formerly NextBus) for predictions. A direct request to its public JSON feed returned live predictions without an API key or scraping TransSee. This is a separate provider from LA Metro and is not a GTFS-Realtime feed.

- [Glendale's NextBus information](https://www.glendaletransit.com/services/beeline-bus/nextbus-google-transit)
- [Public feed documentation](https://retro.umoiq.com/xmlFeedDocs/NextBusXMLFeed.pdf)
- [Route 3 predictions at JPL, southbound toward Glendale Galleria](https://retro.umoiq.com/service/publicJSONFeed?command=predictions&a=glendale&r=03&s=jpl_d)

Use the exact provider IDs: agency `glendale`, route `03` (leading zero required for the verified request), stop tag `jpl_d` (Jet Propulsion Laboratory; numeric stop ID `237`), direction `SBgall`. Prefer the route-and-stop request above: a stop-ID-only request also returned Route 33.

The verified Route 3 response contained `predictions.direction.prediction` entries with string-valued `epochTime` (Unix milliseconds), `seconds`, `minutes`, and `vehicle` (vehicle ID, not coordinates). It also reported `isDeparture` and sometimes `affectedByLayover`. For a next-three boarding display, sort by prediction time, don't discard vehicles still approaching the stop merely because `isDeparture` is false, and show when the data was last refreshed. Treat empty predictions or a failed fetch as unavailable; label any fallback times as scheduled, not live. Some test requests timed out, so a successful API response is not a reliability guarantee.

This is a verified endpoint, not an implemented integration. Before adding it to GitHub Pages, verify browser CORS from the deployed origin and the provider's usage terms, attribution, and polling limits. Keep the static Metro MVP independent of the live feed. For the Garmin Epix Pro 2, [Garmin Connect IQ supports JSON requests through Garmin Connect Mobile](https://developer.garmin.com/connect-iq/articles/core-topics/HTTPS.html); test this endpoint on the watch before building a dedicated iPhone companion.

Future wearable/companion-device goals:

- Provide trip information that can be pushed to watches or companion devices.
- Target devices mentioned by the owner:
  - older Apple Watch Series 4;
  - Amazfit Bip Max or similarly constrained watch;
  - Garmin Epix Pro 2 51mm.
- Show upcoming departure and arrival times on the wearable.
- For the first Garmin Connect IQ app, reuse the Route 3 selection from the web status view. Show the next JPL departures, countdowns, and when the predictions were updated. Show arrival estimates when available and distinguish live predictions from scheduled times.
- Provide alerts as the user approaches a boarding stop, transfer stop, or destination.
- Show stop-by-stop progress during the trip.
- Show ETA and remaining trip progress.
- Potentially track the active trip and display how much of the trip is complete.

Wearable implementation constraints and likely approach:

- This is future work and must not block the static web MVP.
- A static GitHub Pages site cannot reliably push native notifications to all watch platforms by itself.
- Apple Watch support likely requires an iPhone companion path, native app, or integration through web push/Shortcuts/Calendar/Wallet-style reminders, depending on what is practical later.
- Garmin support likely requires Garmin Connect IQ investigation.
- Amazfit/Bip support likely requires separate platform investigation because capabilities vary significantly by model and companion app.
- A pragmatic first step could be browser/PWA notifications on the phone, then watch mirroring through the phone notification system where supported.
- Any location tracking must be opt-in, processed locally where possible, and clearly explain why location permission is requested.
- Do not store or transmit location history to a project-controlled server unless the owner explicitly changes the privacy architecture.

Future map and real-time visualization goals:

- Integrate an interactive map after the static schedule and routing core are reliable.
- Consider Google Maps as a candidate map provider, but verify pricing, quota, API-key restrictions, referrer restrictions, terms, and whether the key can be safely used from a public GitHub Pages site.
- Keep a non-Google map option open if Google Maps cost, key exposure, or terms do not fit the project constraints.
- Overlay Metro rail line geometry on the map using GTFS `shapes.txt` or another verified official source.
- Overlay Bee Line / Beeline bus route geometry after the correct feed/source is verified.
- Show stops/stations on the map with route-aware styling.
- Show known real-time transit vehicle locations when an official, browser-compatible, keyless or safely proxied source is verified.
- If the user is currently on an active trip, show:
  - current trip segment;
  - next stop;
  - ETA to next stop;
  - ETA to final destination;
  - remaining stops;
  - transfer countdowns when applicable;
  - progress along the planned itinerary.
- Do not present stale vehicle positions as live.
- If real-time vehicle data is unavailable, the map must still show scheduled route geometry and scheduled progress estimates where possible.
- Location tracking for active-trip progress must be opt-in and local-first where feasible.
- Do not add a persistent server or paid mapping dependency unless the owner explicitly revises the architecture.

## Not implemented yet

The app does not yet:

- parse the PDF timetable;
- publish generated content-hashed JSON shards;
- run scheduled data refreshes that automatically download, unpack, compile, validate, commit, and deploy generated GTFS data;
- expose any owner-triggered UI control for requesting a backend/static-data refresh;
- implement a real-time provider;
- verify browser CORS for `api.metro.net`;
- implement shareable search URLs;
- implement shadcn comboboxes;
- implement full station lookup or all A Line stops;
- implement Bee Line / Beeline bus data ingestion;
- implement multimodal trip planning with buses, transfers, and line changes;
- implement Google Maps or another interactive map provider;
- overlay rail or Bee Line / Beeline route maps;
- show real-time transit vehicles on a map;
- implement wearable notifications, watch apps, phone companion apps, or active-trip progress tracking;
- implement all Phase 3 UI polish.

## Recommended next work

Finish Phase 2 before starting GTFS ingestion.

The next useful Phase 2 tasks are:

1. Keep query logic independent of React.
2. Expand controlled fixtures to include calendar exceptions more explicitly.
3. Add tests for skipped-stop behavior if the generated data needs to distinguish skipped stops from absent stops.
4. Add tests for result sorting when multiple trips share nearby times.
5. Add tests for exact-boundary behavior at coverage start/end dates.
6. Decide whether `serviceWindows` should remain in the compiled route contract or be replaced by a more GTFS-like calendar structure during Phase 5.
7. Improve Home page state so changing form inputs after a search either clears stale results or clearly labels them as previous results.
8. Improve the origin and destination inputs so the user can type a station/stop name and select from autocomplete results instead of manually scanning a long dropdown list.
   - Use a searchable combobox-style control rather than a plain `<select>`.
   - Support keyboard navigation, mouse selection, and filtering by station name and aliases.
   - Keep the selected value as the stable station key in the URL query params.
   - Handle invalid typed text without crashing or submitting an unknown station key.
   - This becomes more important as generated GTFS data expands from the small fixture to all A Line stops and eventually bus stops.

After Phase 2 is stable, start Phase 4 and Phase 5 together in a dedicated branch because the GTFS parser and compiler need to be validated against the same generated data contract.

## In progress: Phase 4 and Phase 5 GTFS ingestion/compiler

The `phase-4-gtfs-ingestion` branch has started the static GTFS ingestion path.

Implemented:

- Python GTFS row models for routes, stops, trips, stop times, calendars, and calendar date exceptions.
- GTFS CSV parser using the Python standard library.
- Required-file validation for:
  - `routes.txt`;
  - `stops.txt`;
  - `trips.txt`;
  - `stop_times.txt`;
  - `calendar.txt`.
- Optional parsing for `calendar_dates.txt`.
- GTFS compiler that emits the current browser static-data contract:
  - `manifest.json`;
  - generated route catalog;
  - generated station catalog;
  - generated route data.
- CLI entry point:
  - `python3 -m scripts.gtfs.main --input-dir ... --output ...`;
  - `python3 -m scripts.gtfs.main --zip ... --output ...`;
  - `python3 -m scripts.gtfs.main --url ... --output ...`.
- Local UI fixture generation script:
  - `npm run data:gtfs:fixture`;
  - writes generated fixture data directly into `public/data`;
  - keeps manifest fetch paths as `data/...` because the browser resolves them from the Vite/GitHub Pages base path.
- ESLint ignores `.venv`, `venv`, `node_modules`, build output, and Python cache directories so local virtual environments do not break frontend linting.
- Safe ZIP extraction with ZIP-slip path protection.
- URL and local ZIP source support.
- SHA-256 source provenance for ZIP and URL inputs.
- Atomic text writes for generated JSON.
- Minimal synthetic GTFS fixture under `fixtures/gtfs/minimal-valid`.
- Python unit tests for:
  - parsing the minimal feed;
  - compiling the browser contract;
  - writing generated files;
  - missing required-file failures;
  - safe ZIP extraction;
  - ZIP-slip rejection.
- `npm run check` now includes Python GTFS tests through `npm run test:python`.

Python environment status:

- The current GTFS parser/compiler intentionally uses only the Python standard library.
- No `pip install` is required for the current Phase 4/5 slice.
- The code was tested with the system `python3` command available in the local shell.
- A project virtual environment is still recommended as best practice before adding Python dependencies.
- The future PDF parser, XLSX export, Google Sheets integration, richer validation tooling, or code-quality tooling may require packages such as:
  - `pdfplumber`;
  - `openpyxl`;
  - `google-api-python-client`;
  - `pytest`;
  - `ruff`;
  - `mypy`.
- When those dependencies are introduced, pin them in `scripts/requirements.txt` or move to a structured `pyproject.toml` dependency setup before relying on them in CI.
- Do not commit `.venv/`; it is ignored by `.gitignore`.

Recommended local virtual environment setup:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
```

At the current stage, after activating the virtual environment, no package install is necessary to run the GTFS parser/compiler tests.

Commands tested for this GTFS implementation:

```bash
python3 -m unittest discover -s tests
npm run data:gtfs:fixture
python3 -m scripts.gtfs.main --input-dir fixtures/gtfs/minimal-valid --output /tmp/la-metro-gtfs-output
npm run check
```

What those commands verify:

- `python3 -m unittest discover -s tests` verifies the Python parser, compiler, safe ZIP extraction, and generated contract behavior.
- `python3 -m scripts.gtfs.main --input-dir fixtures/gtfs/minimal-valid --output /tmp/la-metro-gtfs-output` verifies the CLI can compile an extracted GTFS directory into static JSON files.
- `npm run check` verifies the combined project:
  - ESLint;
  - TypeScript typecheck;
  - Vitest frontend/domain tests;
  - Python unittest discovery;
  - Vite production build.

Local UI test workflow for generated fixture data:

```bash
npm run data:gtfs:fixture
npm run dev -- --host 127.0.0.1
```

If Vite reports that port `5173` is already in use, use the next port it prints, such as:

```text
http://127.0.0.1:5174/
```

Expected generated fixture UI behavior:

- The station dropdowns should contain:
  - Del Mar;
  - 7th Street/Metro Center;
  - Downtown Long Beach.
- Searching from `Del Mar` to `Downtown Long Beach` on `2026-08-03` after `09:00` should return three trips.
- Searching from `Downtown Long Beach` to `Del Mar` on `2026-08-03` after `09:00` should return one trip.
- Result cards should show the service date, start station/time, end station/time, and collapsed stop details.

Implementation issue found and fixed:

- The first generated-data test copied `/tmp/la-metro-gtfs-output/.` into `public/data`, which produced `public/data/data/...`.
- That was wrong for Vite because `public/data` is served at `/data`, and manifest paths already begin with `data/...`.
- The compiler writer now strips the deployed URL prefix when writing to the output directory.
- With `--output public/data`, generated files now land at:
  - `public/data/manifest.json`;
  - `public/data/catalog/routes.generated.json`;
  - `public/data/catalog/stations.generated.json`;
  - `public/data/routes/a-line/route.generated.json`.
- The manifest still contains browser fetch paths like `data/catalog/stations.generated.json`.

Live Metro rail GTFS issue found and fixed during local validation:

- The official LA Metro rail GTFS feed for route `801` had an empty `route_short_name` value in the tested snapshot.
- The compiler initially used that empty short name to derive the route display name and route slug.
- That produced invalid browser data:
  - manifest route `shortName` was an empty string;
  - generated route slug became `line`;
  - generated route path became `data/routes/line/route.generated.json`;
  - Zod manifest validation rejected the empty short name.
- The compiler now derives the display short name from `route_long_name` when `route_short_name` is blank.
- For `Metro A Line`, the compiler derives:
  - `shortName: "A"`;
  - `slug: "a-line"`;
  - route data path `data/routes/a-line/route.generated.json`.
- The generated local `public/data` files were corrected to use the `a-line` slug and path.
- The stray generated `public/data/routes/line` directory was removed.

Additional live Metro GTFS issue found and fixed:

- The tested live Metro A Line GTFS data contains blank `trip_headsign` values for many or all trips.
- The browser schema previously required every trip `headsign` to be non-empty.
- That could make the UI fail to load validated generated data even though the route, stops, calendar, and stop times were usable.
- The compiler now writes a fallback headsign from `directionLabel` when `trip_headsign` is blank.
- The browser route schema now allows an empty `headsign` for existing generated files and older data snapshots.
- The trip query layer now falls back to `directionLabel` when the result `toward` value would otherwise be blank.
- The result badge text was changed from `GTFS static fixture` to `GTFS static` because current UI data may be generated from either the synthetic fixture or live Metro GTFS.

Frontend test isolation issue found and fixed:

- Home page tests previously coupled themselves to the current checked-in `public/data/manifest.json`.
- After live generated data replaced the fixture manifest, those tests could accidentally load generated paths while still expecting fixture station/trip behavior.
- The Home page tests now use an inline fixture manifest that points at fixture catalogs and fixture route data.
- This keeps tests deterministic regardless of whether `public/data/manifest.json` currently contains synthetic fixture output or live Metro-generated output.
- The submitted-search tests now select the fixture's first service date explicitly so they pass after the fixture expires. All three Home page tests and `npm run check` passed locally on December 3, 2026.

Generated output from the fixture CLI test:

```text
/tmp/la-metro-gtfs-output/manifest.json
/tmp/la-metro-gtfs-output/catalog/routes.generated.json
/tmp/la-metro-gtfs-output/catalog/stations.generated.json
/tmp/la-metro-gtfs-output/routes/a-line/route.generated.json
```

Current Python modules and responsibilities:

- `scripts/gtfs/models.py`: dataclass row models for the subset of GTFS currently parsed.
- `scripts/gtfs/parse.py`: CSV parsing and required-file validation.
- `scripts/gtfs/compile.py`: conversion from parsed GTFS rows into the browser static-data contract.
- `scripts/gtfs/download.py`: ZIP download and safe extraction helpers.
- `scripts/gtfs/main.py`: CLI entry point.
- `scripts/shared/atomic_write.py`: atomic text writes for generated files.
- `scripts/shared/hashing.py`: SHA-256 file hashing for source provenance.

Current generated-data behavior:

- The compiler writes deterministic `.generated.json` filenames.
- It does not yet write content-hashed filenames.
- When `--output public/data` is used, files are written under `public/data/manifest.json`, `public/data/catalog/...`, and `public/data/routes/...`.
- Manifest paths still include the deployed URL prefix `data/...`, for example `data/catalog/stations.generated.json`, because Vite serves `public/data` at `/data`.
- Route summaries now preserve GTFS `route_type` as optional `routeType`.
- The UI maps `routeType` to a broad mode label:
  - `0`, `1`, and `2` currently display as rail-style modes;
  - `3` and `11` display as bus;
  - `4` displays as ferry;
  - `12` displays as monorail;
  - unknown or missing values display as generic transit.
- The current A Line fixture and generated local data are marked with `routeType: 0`.
- It writes `source.sha256` only when compiling from a ZIP path or downloaded URL, because an already extracted `--input-dir` does not provide a canonical source archive to hash.
- It records `source.url` and `source.retrievedAt` in the manifest.
- It computes service coverage from active GTFS calendar dates.
- It emits `serviceWindows` by broad service category for UI diagnostics and high-level availability.
- It also emits exact `serviceDates` per trip so the browser query engine does not rely only on weekday/Saturday/Sunday categories.

Important current limitations:

- The live Metro rail GTFS ZIP has been manually downloaded and compiled locally during this branch.
- The public app can load the checked-in generated A Line data in `public/data`, but the automated GitHub Actions refresh workflow is not wired to that compiler yet.
- The compiler currently targets one route ID at a time, defaulting to `801`.
- Route/station grouping is intentionally conservative and may need refinement after inspecting the real Metro stop hierarchy.
- Shapes, transfers, fare data, alerts, and real-time feeds are not compiled yet.
- Generated filenames are deterministic but not content-hashed yet.
- The scheduled GitHub Actions refresh workflow has not been connected to the compiler yet.

Next data-refresh work:

- Wire the GTFS compiler into GitHub Actions so the repository can refresh schedule data automatically.
- The automated refresh should:
  - download the official Metro rail GTFS ZIP;
  - verify the ZIP can be opened safely;
  - unpack it with ZIP-slip protection;
  - compile route `801` into the browser static-data contract;
  - validate generated JSON with schema/domain tests;
  - avoid committing when the source feed content is unchanged;
  - commit changed generated data with the GitHub Actions bot account;
  - let the existing Pages deployment publish the new static data.
- Prefer scheduled and manual `workflow_dispatch` refresh first because that fits the current serverless GitHub Pages architecture.
- A future UI button such as `Update schedule data` or `Refresh backend data` is desirable, but it needs a safe trigger design.
- A plain public GitHub Pages UI cannot safely store a GitHub token or privileged secret in the browser.
- Possible safe designs for a future UI-triggered refresh:
  - owner-only GitHub Actions manual dispatch from the GitHub web UI;
  - a GitHub Actions workflow badge/link or instructions from the diagnostics page;
  - a local developer command that runs the compiler and commits generated data;
  - an authenticated external trigger only if the owner later accepts adding a secure backend-like component.
- Do not add a browser button that embeds a GitHub token, Metro API key, or other credential in frontend code.

---

# 0. Instructions to Codex CLI

Treat this document as the controlling implementation specification.

Do not replace the architecture with Next.js, Remix, a Node/Express server, Cloudflare Workers, Vercel functions, Supabase, Firebase, MongoDB, PostgreSQL, a hosted SQLite service, or any other server-dependent platform unless the repository owner explicitly changes the constraints.

Before making large changes:

1. Inspect the repository.
2. Summarize the existing structure.
3. Identify which implementation phase is already complete.
4. Propose a small, testable batch of changes.
5. Implement that batch.
6. Run all applicable tests.
7. Report exactly what changed, what passed, and what remains.

Prefer small commits organized by phase. Never commit credentials, OAuth refresh tokens, Google service-account JSON, API keys, cookies, or downloaded private files.

The application must remain usable as a static GitHub Pages site. Every browser feature must work after a normal Vite production build without a backend process.

For every future upgrade, change, design decision, implementation batch, bug fix, or polish pass, update this `NOTES.md` file in the same branch. The notes must capture:

- what changed;
- why it changed;
- current limitations;
- validation performed;
- what remains unfinished;
- any new user-facing behavior or future requirement discovered during the work.

Do not rely on chat history as the only record of project decisions.

---

# 1. Executive summary

The application is a static transit schedule and arrival-query web app.

The word **backend** in this design does not mean a continuously running web server. It means a build-time and scheduled data-engineering pipeline that converts official transit feeds and backup timetable data into immutable static artifacts that can be queried in the browser.

The complete system is:

```text
                         SCHEDULE DATA PATH

 LA Metro static rail GTFS ZIP
              |
              v
 GitHub Actions scheduled ingestion
              |
              +--> validate source files
              +--> normalize GTFS semantics
              +--> filter/compile route data
              +--> produce content-hashed JSON shards
              +--> build a manifest
              +--> run data-integrity tests
              |
              v
 GitHub Pages deployment
              |
              v
 React browser app
              |
              +--> downloads manifest
              +--> downloads only needed route/service shards
              +--> evaluates service dates locally
              +--> finds trips locally
              +--> formats results locally


                         BACKUP DATA PATH

 Published Metro timetable PDF
              |
              v
 Coordinate-based Python PDF parser
              |
              +--> normalized CSV/XLSX
              +--> validation report
              +--> Google Sheets backup
              +--> reviewed manual overrides
              |
              v
 GitHub Actions export
              |
              v
 static fallback JSON deployed with the app


                         OPTIONAL REAL-TIME PATH

 Official Metro keyless browser-compatible endpoint
              |
              v
 Browser fetch with CORS, freshness, and schema checks
              |
              v
 Merge predictions onto static GTFS trips

 If the only suitable feed requires a private key:
 real-time is disabled in the GitHub Pages build.
```

The canonical scheduled source is Metro static rail GTFS. Metro currently publishes separate bus and rail GTFS files, and its rail feed is described as being updated daily, generally Tuesday through Saturday mornings, including temporary rail service changes.

The PDF and Google Sheet are not the normal production database. They are an independent reference and fallback. This separation is important because blindly deriving both the primary and backup data from the same GTFS source would not provide a meaningful backup.

The browser performs the query. There is no runtime SQL database and no runtime API controlled by this project.

---

# 2. Product goals

## 2.1 Primary user goal

A user should be able to ask a practical schedule question such as:

> I am leaving Del Mar Station on Sunday after 9:00 AM. What A Line trains can take me to Downtown Long Beach, when do they leave, when do they arrive, and how long is the ride?

The application should return several upcoming direct trips with:

- origin;
- destination;
- route;
- direction/headsign;
- scheduled departure;
- scheduled arrival;
- duration;
- service date;
- schedule source;
- data generation time;
- source effective range;
- optional real-time prediction;
- optional delay or cancellation status;
- an explicit stale-data warning when appropriate.

## 2.2 Secondary goals

The architecture should make it straightforward to add:

- all LA Metro rail lines;
- station lookup;
- first and last train queries;
- complete station timetables;
- reverse-trip search;
- route maps and shapes;
- interactive map view with rail and Bee Line / Beeline route overlays after provider/API feasibility is verified;
- real-time transit vehicle map display when official compatible data is available;
- nearby-station lookup;
- favorites;
- shareable query URLs;
- installable PWA behavior;
- offline access to the latest downloaded schedule;
- real-time vehicle locations;
- service-alert display;
- direct-trip queries across more than one line;
- transfer routing in a later phase;
- Bee Line / Beeline bus support after feed/source verification;
- multimodal bus-and-rail itinerary planning with ordered segments and transfer instructions;
- active-trip progress display with ETA;
- phone/PWA notifications that can mirror to supported watches;
- future wearable companion support for devices such as Apple Watch, Garmin Epix Pro-class devices, and Amazfit/Bip-class devices after platform capability research;
- historical timetable comparisons;
- PDF-vs-GTFS discrepancy reports.

## 2.3 Explicit non-goals for the first release

The first release does not need:

- user accounts;
- cloud authentication;
- payments;
- private data;
- a server-side session;
- a full multi-agency trip planner;
- fare calculation;
- turn-by-turn pedestrian routing;
- guaranteed live arrival predictions;
- guaranteed ADA elevator status;
- a maintained SQL database;
- automatic route planning with arbitrary transfers;
- a native iOS or Android app.
- native watch applications or guaranteed watch notifications.

---

# 3. Non-negotiable constraints

## 3.1 Cost and hosting

Required:

- GitHub Pages for web hosting.
- GitHub Actions for scheduled ingestion and deployment.
- A public repository whenever needed to keep GitHub Actions and Pages free under the applicable GitHub plan.
- Static assets only at runtime.
- No paid service as a required dependency.

Forbidden unless the owner later revises the architecture:

- Cloudflare Pages.
- Cloudflare Workers.
- Cloudflare D1.
- Vercel.
- Netlify.
- Firebase Hosting.
- Firebase Functions.
- Supabase.
- AWS Lambda.
- AWS API Gateway.
- Azure Functions.
- Google Cloud Run.
- Google Cloud Functions.
- Railway.
- Render.
- Fly.io.
- Heroku.
- A VPS.
- An always-on Raspberry Pi or home computer.
- A traditional Node, Python, Java, or .NET server.
- A hosted Redis or SQL database.
- A secret embedded in the browser bundle.

## 3.2 Runtime behavior

The deployed GitHub Pages site must work after:

```bash
npm ci
npm run build
```

The generated `dist/` directory must contain everything required for static schedule lookup.

The browser may call a third-party official public endpoint only when:

- the endpoint is intended for public use;
- it supports CORS from the GitHub Pages origin;
- it does not require a private secret;
- its usage terms allow the access pattern;
- the app uses responsible caching and polling;
- failure of that endpoint does not break scheduled-trip lookup.

## 3.3 Privacy

The application should not collect personal information.

Do not add analytics by default.

Do not transmit a user's origin, destination, favorites, or current location to an application-controlled server because no such server should exist.

If geolocation is later added, process the coordinates in the browser and explain why the browser requests location permission.

---

# 4. Current external-source facts and architectural implications

This section records source-dependent facts checked on August 3, 2026. These facts can change, so ingestion code must fail clearly rather than assuming they are permanent.

## 4.1 Metro static GTFS

Official Metro documentation states that:

- GTFS is an open transit-data specification.
- Metro publishes separate bus and rail GTFS files.
- The rail GTFS is updated daily, generally Tuesday through Saturday mornings.
- The rail feed may reflect temporary rail service changes.
- The rail feed is hosted in Metro's GitLab project.

Current documented rail ZIP:

```text
https://gitlab.com/LACMTA/gtfs_rail/raw/master/gtfs_rail.zip
```

Architectural implication:

- The build pipeline should download the rail ZIP rather than scrape the PDF for normal scheduled service.
- The action should run daily, preferably after Metro's normal morning update window.
- The action should compare the downloaded SHA-256 hash against the previously processed source and avoid unnecessary generated-data commits when the source is unchanged.

## 4.2 Metro GTFS-Realtime through Swiftly

Official Metro documentation currently states that:

- Metro provides GTFS-Realtime endpoints through Swiftly.
- Access requires requesting a Swiftly API key.
- VehiclePositions can update approximately every 5 seconds.
- TripUpdates can update approximately every 10 seconds.
- Metro's Swiftly agency key for rail is `lametro-rail`.
- Metro does not guarantee the accuracy or timeliness of the data.

Architectural implication:

- A Swiftly key must not be placed in Vite client code.
- A GitHub Actions secret can use the key during a scheduled workflow, but an Actions snapshot is not genuinely live and is unsuitable for 10-second arrival predictions.
- GitHub Pages alone cannot safely proxy a private key.
- Therefore, Swiftly GTFS-Realtime is not a required runtime dependency in this zero-server design.

## 4.3 Metro API at `api.metro.net`

Metro also exposes an OpenAPI document at:

```text
https://api.metro.net/openapi.json
```

At the time of review, the schema included endpoints related to:

- trip detail by route code;
- optional stop-time updates;
- route overview;
- route stops;
- stop times;
- route details;
- shapes;
- trips;
- calendars;
- a documented WebSocket form for trip or vehicle updates.

The OpenAPI schema did not mark many transit-data endpoints as requiring OAuth. However, that alone does not prove:

- browser CORS support;
- stability;
- production support;
- rate limits;
- response compatibility;
- the absence of future authentication requirements.

Architectural implication:

- Treat `api.metro.net` as a candidate optional real-time/public-data source.
- Implement a contract-test spike before depending on it.
- The application must remain fully functional with static GTFS if this API is unavailable.

## 4.4 GitHub Pages

Current GitHub documentation states that GitHub Pages:

- is static-site hosting;
- is available for public repositories under GitHub Free;
- has a recommended source repository size limit of 1 GB;
- has a published-site size limit of 1 GB;
- has a soft bandwidth limit of 100 GB per month;
- supports deployment using GitHub Actions.

Architectural implication:

- Do not deploy raw historical GTFS archives with the site.
- Keep generated data compact and route-sharded.
- Do not use GitHub Pages as a general commercial SaaS backend.
- The transit utility should remain a static informational application.

## 4.5 GitHub Actions

Current GitHub documentation states that:

- standard GitHub-hosted Actions runners are free for public repositories;
- scheduled workflows may be delayed under load;
- scheduling at an unusual minute reduces contention;
- a public repository's scheduled workflows may be disabled after 60 days without repository activity.

Architectural implication:

- Do not promise an exact ingestion minute.
- Use a non-zero minute such as `17` or `37`.
- Provide a manual `workflow_dispatch` trigger.
- Show the latest successful data-generation time in the UI.
- Add operational documentation explaining how to re-enable a disabled schedule.
- Do not use GitHub Actions for second-by-second or minute-by-minute live arrival polling.

## 4.6 Vite secrets

Vite documentation explicitly states that `VITE_*` variables are bundled into client source and must not contain sensitive information.

Architectural implication:

- Never create `VITE_SWIFTLY_API_KEY`.
- Never create `VITE_GOOGLE_SERVICE_ACCOUNT_JSON`.
- Never create a public runtime configuration file containing credentials.
- Secrets may exist only in GitHub Actions secrets and only for build-time jobs.

## 4.7 Google Sheets API

Google Sheets provides per-minute API quotas. Current documentation lists limits such as 300 read and 300 write requests per minute per project, with lower per-user limits. Standard low-volume usage has historically been available without an additional charge, but Google documentation in 2026 also discusses evolving standardized Workspace API billing thresholds.

Architectural implication:

- Sheets must be optional.
- The normal browser query path must not call Sheets.
- Only a scheduled or manually triggered GitHub Action should write backup data.
- Use batch operations.
- Keep frequency low.
- The repository must still work if Google integration is never configured.

---

# 5. Architecture decisions

## ADR-001: Use static compiled JSON instead of a runtime database

**Decision:** Compile GTFS into query-optimized JSON at build time.

**Reasoning:**

- The schedule is mostly read-only.
- A single rail line is small.
- Browser filtering is fast.
- GitHub Pages serves JSON well.
- A SQL database would require a runtime service.
- Static artifacts are easy to version, inspect, cache, test, and recover.

**Consequences:**

- Data updates are eventually consistent with the most recent successful workflow.
- Queries must be implemented in TypeScript.
- Multi-route transfer routing may later require a more sophisticated compact graph format.
- Content-hashed files are required to prevent stale-cache confusion.

## ADR-002: Static GTFS is the canonical schedule source

**Decision:** Use Metro rail GTFS as the normal schedule source.

**Reasoning:**

- GTFS is machine-readable.
- It includes every trip and stop time, not only printed timing points.
- It represents service calendars and exceptions.
- It avoids fragile PDF parsing for normal operation.

**Consequences:**

- GTFS identifiers and semantics must be handled correctly.
- Data must be validated because a syntactically valid feed can still contain unexpected changes.
- The app must display the GTFS source timestamp and checksum.

## ADR-003: PDF/Sheets is an independent backup

**Decision:** Parse the timetable PDF separately and maintain a normalized backup in Google Sheets.

**Reasoning:**

- The printed timetable is independently auditable by a human.
- It can expose discrepancies or GTFS publishing mistakes.
- Sheets provides a convenient correction and review interface.
- It preserves a usable reference if the GTFS endpoint changes.

**Consequences:**

- PDF parsing needs coordinate-aware logic and manual review.
- The PDF contains timing points, not necessarily every station or platform record.
- Fallback results must be labeled clearly because their granularity can differ from GTFS.

## ADR-004: Real-time is optional and capability-detected

**Decision:** Real-time functionality must be behind a provider interface and runtime capability check.

**Reasoning:**

- The official Swiftly feed requires a key.
- A static browser app cannot protect a private key.
- An alternate Metro endpoint may or may not remain public and CORS-compatible.
- Scheduled queries are still useful without real-time.

**Consequences:**

- The UI needs `scheduled only`, `real-time available`, `real-time stale`, and `real-time unavailable` states.
- No result should silently present scheduled data as live.
- Provider failures must not break the search form.

## ADR-005: Content-hashed data shards

**Decision:** Generated data files use content hashes in filenames and are referenced by a small manifest.

Example:

```text
data/manifest.json
data/catalog/routes.74d9cb0a.json
data/routes/a-line/route.1e4067c8.json
data/routes/a-line/services/weekday.4a14c07d.json
data/routes/a-line/services/saturday.08a6e7bd.json
data/routes/a-line/services/sunday.8fc5d511.json
```

**Reasoning:**

- GitHub Pages cache headers are not fully controlled by the app.
- Hashed filenames are immutable by definition.
- Only the manifest needs freshness checking.

**Consequences:**

- The build pipeline must generate the manifest last.
- Old files should be pruned from the deployment directory.
- Browser fetches should use `cache: "no-cache"` for the manifest.

## ADR-006: TypeScript domain core independent of React

**Decision:** Put schedule and query logic in pure TypeScript modules with no React dependency.

**Reasoning:**

- Algorithms are easier to unit-test.
- UI code remains simple.
- The same core can later power a CLI, worker, or native wrapper.

---

# 6. Repository layout

Recommended single-repository structure:

```text
la-metro-query/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml
│   │   ├── deploy-pages.yml
│   │   ├── refresh-gtfs.yml
│   │   └── refresh-pdf-backup.yml
│   └── dependabot.yml
├── docs/
│   ├── architecture.md
│   ├── data-contract.md
│   ├── operations.md
│   ├── realtime-provider-spike.md
│   └── source-attribution.md
├── fixtures/
│   ├── gtfs/
│   │   ├── minimal-valid/
│   │   ├── overnight-times/
│   │   ├── calendar-exceptions/
│   │   └── skipped-stops/
│   └── pdf/
│       ├── expected-normalized/
│       └── parser-regression/
├── public/
│   ├── favicon.svg
│   ├── icons/
│   └── data/
│       └── .gitkeep
├── scripts/
│   ├── gtfs/
│   │   ├── __init__.py
│   │   ├── download.py
│   │   ├── models.py
│   │   ├── parse.py
│   │   ├── normalize.py
│   │   ├── compile.py
│   │   ├── validate.py
│   │   ├── manifest.py
│   │   └── main.py
│   ├── pdf/
│   │   ├── __init__.py
│   │   ├── download.py
│   │   ├── inspect_layout.py
│   │   ├── parse_timetable.py
│   │   ├── normalize.py
│   │   ├── validate.py
│   │   ├── export_xlsx.py
│   │   ├── export_sheets.py
│   │   └── main.py
│   ├── shared/
│   │   ├── hashing.py
│   │   ├── atomic_write.py
│   │   ├── logging.py
│   │   └── provenance.py
│   └── requirements.txt
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   ├── components/
│   │   ├── app-shell.tsx
│   │   ├── data-freshness-banner.tsx
│   │   ├── error-boundary.tsx
│   │   ├── route-badge.tsx
│   │   ├── station-combobox.tsx
│   │   ├── trip-result-card.tsx
│   │   └── ui/
│   ├── features/
│   │   ├── journey-search/
│   │   ├── station-board/
│   │   ├── settings/
│   │   └── diagnostics/
│   ├── lib/
│   │   ├── api/
│   │   │   ├── static-data-client.ts
│   │   │   ├── realtime-provider.ts
│   │   │   ├── metro-public-provider.ts
│   │   │   └── no-realtime-provider.ts
│   │   ├── domain/
│   │   │   ├── types.ts
│   │   │   ├── service-calendar.ts
│   │   │   ├── service-time.ts
│   │   │   ├── direction.ts
│   │   │   ├── trip-query.ts
│   │   │   ├── realtime-merge.ts
│   │   │   └── provenance.ts
│   │   ├── schemas/
│   │   │   ├── manifest.ts
│   │   │   ├── route.ts
│   │   │   ├── service.ts
│   │   │   └── realtime.ts
│   │   ├── storage/
│   │   │   ├── favorites.ts
│   │   │   └── recent-searches.ts
│   │   └── utils/
│   ├── pages/
│   │   ├── home-page.tsx
│   │   ├── station-page.tsx
│   │   ├── about-page.tsx
│   │   ├── diagnostics-page.tsx
│   │   └── not-found-page.tsx
│   ├── test/
│   │   ├── setup.ts
│   │   └── builders.ts
│   ├── index.css
│   └── main.tsx
├── tests/
│   ├── e2e/
│   └── data/
├── .editorconfig
├── .gitignore
├── components.json
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── pyproject.toml
├── README.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
└── vitest.config.ts
```

A smaller repository is acceptable at the beginning, but preserve the separation between:

- data ingestion;
- data contracts;
- pure query logic;
- React presentation;
- deployment workflows.

---

# 7. Frontend technology choices

## 7.1 Required

- React.
- TypeScript in strict mode.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- React Router for shareable pages and future station routes.
- Zod for validating downloaded JSON at runtime.
- Vitest and React Testing Library.
- ESLint.
- Prettier or an equivalent formatter.

## 7.2 Recommended

- `date-fns` for display-level date manipulation.
- Avoid timezone ambiguity by treating the selected service date as an explicit `YYYY-MM-DD` string in `America/Los_Angeles`.
- TanStack Query is optional. It is useful for request caching and retry control, but the static-data client can also be implemented without it.
- `lucide-react` for icons, which aligns well with shadcn/ui.
- Playwright for a small number of end-to-end tests.
- `vite-plugin-pwa` only after the basic data-freshness strategy is correct.

## 7.3 Tailwind and shadcn setup

Use current official Vite-compatible installation instructions at implementation time.

As of this document, modern Tailwind installation uses the Vite plugin:

```bash
npm install tailwindcss @tailwindcss/vite
```

The Vite config should include the Tailwind plugin.

Initialize shadcn using its current Vite template or initialization command. Do not blindly copy instructions intended for an older Tailwind major version.

Suggested command flow:

```bash
npm create vite@latest . -- --template react-ts
npm install
npm install tailwindcss @tailwindcss/vite
npx shadcn@latest init
```

Install only the components actually used. Likely initial components:

```bash
npx shadcn@latest add \
  alert \
  badge \
  button \
  calendar \
  card \
  command \
  dialog \
  dropdown-menu \
  input \
  label \
  popover \
  select \
  separator \
  sheet \
  skeleton \
  table \
  tabs \
  tooltip
```

The exact CLI syntax may change. Codex should inspect current official docs before executing commands.

---

# 8. GitHub Pages configuration

## 8.1 Project site base path

For a repository named `la-metro-query`, the project-site URL will generally be:

```text
https://OWNER.github.io/la-metro-query/
```

Configure Vite:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/la-metro-query/" : "/",
  plugins: [react(), tailwindcss()],
});
```

A more portable approach uses the repository name provided by GitHub Actions and passes `VITE_BASE_PATH` as a non-secret build variable. This variable is safe because a base path is public.

All data URLs must be resolved against `import.meta.env.BASE_URL`:

```ts
const dataUrl = new URL("data/manifest.json", window.location.origin + import.meta.env.BASE_URL);
```

Do not use hard-coded root-relative paths such as `/data/manifest.json` because they break on a project Pages site.

## 8.2 SPA routing on Pages

GitHub Pages does not provide a configurable SPA fallback.

Preferred first-release option:

- Use `HashRouter`.

Example:

```text
https://OWNER.github.io/la-metro-query/#/search?from=...
```

This avoids 404 handling entirely.

Alternative later option:

- Use `BrowserRouter`.
- Copy `index.html` to `404.html`.
- Add a Pages SPA redirect script.

Use the alternative only if clean paths matter enough to justify the additional complexity.

## 8.3 Pages deployment workflow permissions

A Pages deployment job should use minimum permissions:

```yaml
permissions:
  contents: read
  pages: write
  id-token: write
```

Use:

- `actions/configure-pages`;
- `actions/upload-pages-artifact`;
- `actions/deploy-pages`.

Pin third-party actions to full commit SHAs in production. Version tags may be shown in documentation for readability, but SHA pinning reduces supply-chain risk.

---

# 9. Static GTFS ingestion pipeline

## 9.1 Input

Primary URL:

```text
https://gitlab.com/LACMTA/gtfs_rail/raw/master/gtfs_rail.zip
```

The URL must be configurable in one non-secret configuration file:

```yaml
sources:
  metro_rail_gtfs:
    url: https://gitlab.com/LACMTA/gtfs_rail/raw/master/gtfs_rail.zip
    agency_timezone: America/Los_Angeles
    expected_agency_name_contains: Metro
```

Do not scatter source URLs across scripts.

## 9.2 Download behavior

The downloader must:

1. Create a temporary directory.
2. Fetch with a descriptive user agent.
3. Use a timeout.
4. Follow redirects.
5. Fail on non-2xx responses.
6. Reject an implausibly small response.
7. Verify ZIP magic bytes.
8. Compute SHA-256.
9. Preserve response headers in provenance metadata when available:
   - ETag;
   - Last-Modified;
   - Content-Length;
   - final URL.
10. Write atomically.
11. Never overwrite the last known good generated dataset until the new feed passes all validations.

Suggested user agent:

```text
la-metro-query/0.1 (+https://github.com/OWNER/la-metro-query)
```

## 9.3 Required and optional GTFS files

At minimum inspect:

- `agency.txt`;
- `routes.txt`;
- `trips.txt`;
- `stops.txt`;
- `stop_times.txt`.

Service evaluation requires at least one of:

- `calendar.txt`;
- `calendar_dates.txt`.

Useful optional files:

- `shapes.txt`;
- `feed_info.txt`;
- `transfers.txt`;
- `pathways.txt`;
- `levels.txt`.

The parser must not assume that both `calendar.txt` and `calendar_dates.txt` exist.

## 9.4 CSV parsing requirements

GTFS files are CSV with headers.

Parser requirements:

- UTF-8 with BOM tolerance.
- Preserve IDs as strings even if numeric-looking.
- Trim only where allowed.
- Do not coerce stop IDs or trip IDs to integers.
- Accept extra unknown columns.
- Reject missing required columns.
- Produce clear line-numbered errors.
- Detect duplicate primary identifiers where uniqueness is expected.
- Avoid loading unnecessary full-feed columns into memory.

Python is recommended for ingestion because it is convenient for ZIP, CSV, validation, PDF parsing, and Excel export. A database is not required.

## 9.5 Route discovery

Do not assume that the A Line's `route_id` is permanently `801`.

Discover the route from `routes.txt` using configurable matching rules:

```yaml
routes:
  - slug: a-line
    short_name: A
    long_name_contains:
      - A Line
    legacy_route_codes:
      - "801"
```

Selection algorithm:

1. Prefer exact `route_short_name == "A"`.
2. Validate expected rail `route_type`.
3. Use long-name matching as confirmation.
4. If multiple candidates remain, fail with a diagnostic listing them.
5. Record the selected `route_id`, short name, long name, and color in the manifest.

Never silently select the first match.

## 9.6 Station and platform semantics

GTFS can represent:

- parent stations;
- platforms;
- entrances;
- boarding areas.

The app should expose rider-facing stations while retaining platform-level stop IDs for trip matching.

Recommended compiled structure:

```ts
interface CompiledStation {
  stationKey: string;
  name: string;
  normalizedName: string;
  latitude?: number;
  longitude?: number;
  parentStopId?: string;
  platformStopIds: string[];
  routeIds: string[];
  aliases: string[];
}
```

Station grouping rules:

1. If a stop has `location_type == 1`, treat it as a parent station.
2. Group child platform stops by `parent_station`.
3. If a platform has no parent, create a synthetic station group.
4. Use stable, project-owned `stationKey` values for URLs.
5. Keep all original Metro stop IDs in arrays.
6. Never join real-time data using only the station key; use original GTFS IDs.

## 9.7 Trip filtering

For the selected route:

1. Read all `trips.txt` rows with the selected route ID.
2. Retain:
   - trip ID;
   - service ID;
   - direction ID;
   - headsign;
   - short name if present;
   - shape ID;
   - block ID if needed;
   - wheelchair accessibility fields.
3. Read only matching rows from `stop_times.txt`.
4. Sort by `stop_sequence`.
5. Reject or quarantine trips with:
   - fewer than two served stops;
   - duplicate stop sequence;
   - decreasing times not explainable by malformed input;
   - missing service ID;
   - unknown stop ID.

## 9.8 GTFS time parsing

GTFS permits times beyond `24:00:00`.

Represent all scheduled times as integer seconds after the beginning of the service day:

```ts
type ServiceSeconds = number;
```

Examples:

```text
03:45:00 -> 13,500
23:59:00 -> 86,340
24:03:00 -> 86,580
25:18:00 -> 91,080
```

Never parse GTFS times directly into JavaScript `Date` objects during ingestion.

Parser:

```python
def parse_gtfs_time(value: str) -> int:
    hours, minutes, seconds = map(int, value.split(":"))
    if hours < 0 or minutes not in range(60) or seconds not in range(60):
        raise ValueError(...)
    return hours * 3600 + minutes * 60 + seconds
```

Arrival and departure can be blank for non-timepoint stops in some feeds. Define a policy:

- Prefer departure for origin lookup.
- Prefer arrival for destination lookup.
- If one is missing, use the other.
- If both are missing, interpolate only if the app explicitly implements and labels interpolation.
- The first release should preferably omit unusable stop-time records rather than invent times.

## 9.9 Service calendars

Correct service-date evaluation is critical.

### Base calendar

For each `calendar.txt` row:

- service ID;
- weekday flags;
- start date;
- end date.

### Exceptions

For each `calendar_dates.txt` row:

- `exception_type == 1`: service added;
- `exception_type == 2`: service removed.

Evaluation for a date:

1. Parse the selected date as a calendar date in `America/Los_Angeles`.
2. Include service IDs whose base calendar:
   - contains the date;
   - has the appropriate weekday flag.
3. Apply all exceptions for the date:
   - add type 1;
   - remove type 2.
4. If no `calendar.txt` exists, derive active services solely from type-1 calendar dates.
5. Never infer holidays from a hard-coded United States holiday list when GTFS exceptions are available.

Compiled calendar example:

```json
{
  "timezone": "America/Los_Angeles",
  "services": {
    "service_123": {
      "start": "2026-06-28",
      "end": "2026-12-12",
      "weekdays": [1, 1, 1, 1, 1, 0, 0]
    }
  },
  "exceptions": {
    "2026-09-07": {
      "added": ["sunday_service"],
      "removed": ["weekday_service"]
    }
  }
}
```

For the A Line-only build, service data can be filtered to service IDs actually referenced by A Line trips.

## 9.10 Direction labels

GTFS `direction_id` is only `0` or `1`; it does not inherently mean northbound or southbound.

Determine labels through a configuration-backed validation process:

1. Examine terminal stations for each direction ID.
2. Examine trip headsigns.
3. Confirm with route geometry or known route order.
4. Store rider-facing labels:
   - `northbound`;
   - `southbound`;
   - terminal/headsign.
5. Fail validation if the mapping changes unexpectedly.

Example config generated after discovery:

```json
{
  "directionLabels": {
    "0": {
      "label": "Northbound",
      "toward": "Pomona North"
    },
    "1": {
      "label": "Southbound",
      "toward": "Downtown Long Beach"
    }
  }
}
```

The actual direction-ID mapping must be discovered from the current feed.

## 9.11 Stop patterns

Many trips share the same ordered stops and travel-time pattern.

To reduce file size:

- deduplicate stop sequences into `patterns`;
- store trips referencing a pattern;
- optionally store a base time plus offsets.

Example:

```json
{
  "patterns": {
    "p1": {
      "stationKeys": [
        "downtown-long-beach",
        "willow-st",
        "del-amo",
        "compton",
        "willowbrook-rosa-parks"
      ],
      "stopIds": [
        "stopA",
        "stopB",
        "stopC",
        "stopD",
        "stopE"
      ]
    }
  },
  "trips": [
    {
      "tripId": "12345",
      "serviceId": "WKD",
      "directionId": 0,
      "patternId": "p1",
      "arrivalSeconds": [21600, 22320, 22620, 23040, 23580],
      "departureSeconds": [21600, 22320, 22620, 23040, 23580]
    }
  ]
}
```

For the MVP, readability is more important than maximal compression. Optimize only after measuring generated sizes.

## 9.12 Generated provenance

Every dataset must include:

```ts
interface DatasetProvenance {
  schemaVersion: number;
  generatedAt: string;
  sourceUrl: string;
  sourceFinalUrl?: string;
  sourceSha256: string;
  sourceEtag?: string;
  sourceLastModified?: string;
  feedVersion?: string;
  feedStartDate?: string;
  feedEndDate?: string;
  agencyTimezone: "America/Los_Angeles";
  compilerVersion: string;
  gitCommit?: string;
}
```

The UI should expose a human-readable subset under About or Diagnostics.

---

# 10. Static JSON data contract

## 10.1 Manifest

`public/data/manifest.json` is the only stable entry point.

Example:

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-08-03T15:17:34Z",
  "agencyTimezone": "America/Los_Angeles",
  "primarySource": {
    "type": "gtfs-static",
    "name": "LA Metro Rail GTFS",
    "sha256": "abc123...",
    "retrievedAt": "2026-08-03T15:15:02Z"
  },
  "catalog": {
    "routes": "catalog/routes.74d9cb0a.json",
    "stations": "catalog/stations.a001c51e.json",
    "calendar": "calendar/calendar.83cab920.json"
  },
  "routes": {
    "a-line": {
      "route": "routes/a-line/route.1e4067c8.json",
      "services": "routes/a-line/services.6b26c7ae.json",
      "backup": "backup/a-line-pdf.51ce8bd0.json"
    }
  },
  "realtime": {
    "mode": "disabled",
    "provider": null,
    "reason": "No verified keyless browser-compatible provider"
  }
}
```

## 10.2 Runtime validation

The browser must validate the manifest with Zod before using it.

If validation fails:

- do not crash;
- show a data error;
- offer the Diagnostics page;
- preserve any previously cached valid dataset if PWA caching is enabled.

## 10.3 Route catalog

```ts
interface RouteSummary {
  slug: string;
  gtfsRouteId: string;
  shortName: string;
  longName: string;
  color?: string;
  textColor?: string;
  mode: "rail";
  directionLabels: Record<string, {
    label: string;
    toward: string;
  }>;
}
```

## 10.4 Station catalog

Station records should be route-independent enough to support future lines.

```ts
interface StationRecord {
  stationKey: string;
  displayName: string;
  normalizedName: string;
  aliases: string[];
  latitude?: number;
  longitude?: number;
  parentStopIds: string[];
  platformStopIds: string[];
  routes: string[];
}
```

## 10.5 Compiled route data

Recommended initial representation:

```ts
interface CompiledRouteData {
  schemaVersion: 1;
  route: RouteSummary;
  stationOrderByDirection: Record<string, string[]>;
  patterns: Record<string, CompiledPattern>;
  trips: CompiledTrip[];
}

interface CompiledPattern {
  patternId: string;
  directionId: 0 | 1;
  stopIds: string[];
  stationKeys: string[];
  pickupTypes?: number[];
  dropOffTypes?: number[];
}

interface CompiledTrip {
  tripId: string;
  serviceId: string;
  directionId: 0 | 1;
  headsign?: string;
  patternId: string;
  arrivals: number[];
  departures: number[];
  wheelchairAccessible?: number;
}
```

If route data grows too large, shard by service family or direction.

## 10.6 Fallback PDF data

```ts
interface PdfFallbackDataset {
  schemaVersion: 1;
  source: {
    url: string;
    effectiveDate: string;
    retrievedAt: string;
    sha256: string;
    parserVersion: string;
    reviewed: boolean;
  };
  timingPointStations: PdfStation[];
  trips: PdfFallbackTrip[];
  notes: PdfSpecialNote[];
  validation: PdfValidationSummary;
}

interface PdfFallbackTrip {
  fallbackTripKey: string;
  serviceCategory:
    | "weekday"
    | "saturday"
    | "sunday-holiday";
  direction: "northbound" | "southbound";
  stopTimes: Array<{
    stationKey: string;
    serviceSeconds: number | null;
  }>;
  noteCodes: string[];
}
```

Do not pretend PDF-generated trip keys are official GTFS trip IDs.

---

# 11. Browser query algorithm

## 11.1 Input model

```ts
interface JourneyQuery {
  routeSlug: string;
  originStationKey: string;
  destinationStationKey: string;
  serviceDate: string;       // YYYY-MM-DD
  earliestTime: string;      // HH:mm
  maxResults: number;
}
```

## 11.2 Validation

Reject:

- missing stations;
- identical origin and destination;
- invalid date;
- invalid time;
- unsupported route;
- date outside published feed range, unless fallback coverage exists.

## 11.3 Direction determination

For every route pattern containing both stations:

1. Find the origin index.
2. Find the destination index.
3. Accept only if destination index is greater than origin index.
4. The pattern's direction is therefore valid for the query.

Do not determine direction only by comparing one global station list because some trips can short-turn or skip stops.

## 11.4 Active-service determination

Use the compiled service calendar.

Function signature:

```ts
function activeServiceIds(
  date: string,
  calendar: CompiledCalendar
): Set<string>;
```

Unit-test:

- normal weekday;
- Saturday;
- Sunday;
- holiday added service;
- weekday service removed;
- feed start and end dates;
- dates with only calendar exceptions;
- DST transition dates.

## 11.5 Time comparison

Convert form time to service seconds:

```ts
function parseClockTimeToServiceSeconds(value: string): number;
```

For a normal same-day search:

```text
09:00 -> 32,400
```

For searches after midnight, there is an important product choice.

Recommended first-release behavior:

- A selected date means the transit service day beginning on that date.
- A query from `00:00` to approximately `03:00` can include:
  - trips belonging to that selected date at `00:xx`;
  - optionally previous-service-day trips represented as `24:xx` or later.

Because riders think in civil dates while GTFS thinks in service days, implement an explicit helper that queries both the selected date and previous date when needed.

Suggested algorithm:

1. Query selected service date using seconds `0..`.
2. If clock time is before a configurable cutoff such as `04:00`:
   - also evaluate previous service date;
   - compare its trip times using `24:00 + clock seconds`.
3. Merge and sort by actual civil instant.
4. Label after-midnight results carefully.

Do not silently omit `24:xx` trips.

## 11.6 Direct-trip lookup

Pseudo-code:

```ts
function findDirectTrips(
  query: JourneyQuery,
  routeData: CompiledRouteData,
  calendar: CompiledCalendar
): JourneyResult[] {
  const serviceIds = activeServiceIds(query.serviceDate, calendar);
  const earliest = parseClockTimeToServiceSeconds(query.earliestTime);
  const results: JourneyResult[] = [];

  for (const trip of routeData.trips) {
    if (!serviceIds.has(trip.serviceId)) continue;

    const pattern = routeData.patterns[trip.patternId];
    const originIndex = pattern.stationKeys.indexOf(query.originStationKey);
    const destinationIndex = pattern.stationKeys.indexOf(query.destinationStationKey);

    if (originIndex < 0 || destinationIndex <= originIndex) continue;

    const departure = trip.departures[originIndex] ?? trip.arrivals[originIndex];
    const arrival = trip.arrivals[destinationIndex] ?? trip.departures[destinationIndex];

    if (departure == null || arrival == null) continue;
    if (departure < earliest) continue;
    if (arrival < departure) continue;

    results.push({
      tripId: trip.tripId,
      departure,
      arrival,
      durationSeconds: arrival - departure,
      directionId: trip.directionId,
      headsign: trip.headsign,
      source: "gtfs-static"
    });
  }

  return results
    .sort((a, b) => a.departure - b.departure)
    .slice(0, query.maxResults);
}
```

For performance, build an index rather than scanning every trip once the MVP works.

## 11.7 Query index optimization

Recommended index:

```ts
type StationPairKey = `${string}>${string}`;

interface RouteQueryIndex {
  byStationPair: Record<StationPairKey, Array<{
    tripIndex: number;
    originIndex: number;
    destinationIndex: number;
  }>>;
}
```

Alternatively, index departures by origin station:

```ts
interface DepartureIndexEntry {
  tripIndex: number;
  stopIndex: number;
  departure: number;
}
```

Then:

1. binary-search departures at the origin;
2. inspect only candidate trips;
3. verify destination later in the pattern.

Measure before optimizing. A Line-only data may be fast enough with a simple scan.

## 11.8 Output

```ts
interface JourneyResult {
  routeSlug: string;
  tripId?: string;
  fallbackTripKey?: string;
  serviceDate: string;
  originStationKey: string;
  destinationStationKey: string;
  scheduledDeparture: number;
  scheduledArrival: number;
  predictedDeparture?: number;
  predictedArrival?: number;
  durationSeconds: number;
  directionLabel: string;
  toward: string;
  realtimeStatus:
    | "not-configured"
    | "unavailable"
    | "fresh"
    | "stale"
    | "canceled"
    | "skipped";
  source: "gtfs-static" | "pdf-fallback";
}
```

---

# 12. Real-time provider architecture

## 12.1 Provider interface

```ts
interface RealtimeProvider {
  readonly id: string;

  isConfigured(): boolean;

  fetchTripUpdates(input: {
    route: RouteSummary;
    tripIds: string[];
    signal: AbortSignal;
  }): Promise<RealtimeSnapshot>;
}
```

Implement:

- `NoRealtimeProvider`;
- `MetroPublicRealtimeProvider` only after verification.

Do not implement a Swiftly browser provider with a private key.

## 12.2 Candidate Metro public API verification spike

Before production code, create `docs/realtime-provider-spike.md` and record:

1. Candidate endpoint URLs.
2. Test date and time.
3. HTTP status.
4. Browser CORS result from:
   - localhost Vite dev server;
   - deployed GitHub Pages origin.
5. Authentication requirement.
6. Response content type.
7. Response schema examples.
8. Rail agency ID.
9. A Line route code discovered from the API.
10. Static GTFS trip-ID compatibility.
11. Stop-ID compatibility.
12. Feed timestamp availability.
13. Update frequency.
14. Rate-limit headers.
15. Failure behavior.
16. Terms and attribution requirements.

Potential endpoints visible in the current OpenAPI schema include forms similar to:

```text
/LACMTA_Rail/trip_detail/route_code/{route_code}
  ?include_stop_time_updates=true

/LACMTA_Rail/route_overview/{route_code}

/ws/LACMTA_Rail/trip_updates/{route_codes}
```

These paths are candidates, not guaranteed contracts.

## 12.3 CORS test

A successful command-line request is not enough. CORS must be tested in a real browser.

Create a development-only diagnostics button that:

```ts
fetch(candidateUrl, {
  method: "GET",
  mode: "cors",
  cache: "no-store",
  signal
});
```

Record whether the browser permits the response.

## 12.4 Freshness rules

A real-time snapshot must include or derive a feed timestamp.

Suggested thresholds:

- Fresh: age <= 60 seconds.
- Aging: 60–120 seconds.
- Stale: > 120 seconds.
- Invalid: timestamp in the future beyond clock-skew tolerance.
- Unavailable: fetch failed or response invalid.

Thresholds should be configurable.

## 12.5 Polling

Only poll while:

- results requiring live updates are visible;
- the document is visible;
- the browser is online.

Suggested interval:

- 15 seconds for a provider documented to update every 10 seconds;
- never poll more frequently than the provider's documented update rate;
- exponential backoff on failure;
- stop after repeated failures and allow manual retry.

Use:

- `AbortController`;
- `document.visibilityState`;
- `navigator.onLine`;
- request deduplication;
- a single shared polling loop, not one loop per result card.

## 12.6 Merging GTFS-Realtime

Trip updates can identify trips using combinations of:

- trip ID;
- route ID;
- direction ID;
- start date;
- start time;
- schedule relationship.

Preferred matching:

1. exact trip ID;
2. verify route;
3. verify service/start date when supplied;
4. verify stop ID or stop sequence.

Handle:

- absolute event time;
- relative delay;
- canceled trips;
- skipped stops;
- no-data relationships;
- missing destination update;
- duplicated trip IDs across service contexts.

Never apply a delay from one trip to another merely because route and departure time are similar.

## 12.7 Honest UI labels

Allowed labels:

- `Scheduled`.
- `Live prediction`.
- `Live data is stale`.
- `Real-time unavailable`.
- `Canceled`.
- `Stop skipped`.

Do not label scheduled GTFS times as `Live`.

---

# 13. PDF parsing and Google Sheets backup

## 13.1 Source

Initial PDF:

```text
https://cdn.beta.metro.net/wp-content/uploads/2025/09/17124631/801_TT_09-21-25.pdf
```

The timetable is effective September 21, 2025 and contains A Line schedule matrices and special note codes.

## 13.2 Why coordinate parsing is required

Plain PDF text extraction flattens the timetable and can interleave:

- station headings;
- row times;
- direction sections;
- note letters;
- em dashes;
- AM/PM markers.

Use a coordinate-aware library such as `pdfplumber`.

Do not use OCR unless the PDF stops containing extractable text. OCR introduces avoidable time and digit errors.

## 13.3 Parser phases

### Phase A: document inspection

Generate a diagnostic JSON for every word:

```json
{
  "page": 1,
  "text": "4:08A",
  "x0": 102.1,
  "x1": 123.5,
  "top": 311.7,
  "bottom": 318.2
}
```

Generate page images with optional overlays during development only.

### Phase B: section detection

Detect headings such as:

- Monday through Friday;
- Saturday, Sunday and Holiday;
- Northbound to Pomona North;
- Southbound to Long Beach.

Do not assume fixed page numbers forever.

### Phase C: station-column detection

Extract header words and cluster them into known timing-point station labels.

Store expected station order in parser fixtures, but allow controlled matching aliases.

The published timetable includes timing-point stations such as:

- Downtown Long Beach;
- Willow St;
- Del Amo;
- Compton;
- Willowbrook/Rosa Parks;
- Florence;
- Washington;
- Pico;
- 7th Street/Metro Center;
- Historic Broadway;
- Little Tokyo/Arts District;
- Union Station;
- Highland Park;
- Memorial Park;
- Sierra Madre Villa;
- Duarte/City of Hope;
- APU/Citrus College;
- San Dimas;
- Pomona North.

The parser must verify the actual list found in the current PDF.

### Phase D: token classification

Recognize:

- timetable times;
- em dash/no-service cells;
- note prefixes such as `B`, `C`, or `E`;
- AM marker `A`;
- PM marker `P`;
- headers and prose to ignore.

Time token regex should accept examples such as:

```text
4:00A
12:03P
E11:27
12:03A
4:13
```

Do not finalize the regex until inspecting actual extracted tokens.

### Phase E: row grouping

Group tokens by vertical coordinate with a tolerance.

Because PDF rows can drift slightly, use clustering rather than exact equality.

Then assign tokens to the nearest station-column center.

A valid row should have exactly one logical cell per timing-point column after accounting for blanks/dashes.

### Phase F: AM/PM inference

Many printed timetable cells omit repeated `A` or `P` markers.

Inference rules must be deterministic and validated:

1. Anchor explicit AM/PM markers.
2. Convert each visible clock time to candidate service seconds.
3. Traverse a trip in travel direction.
4. Choose the earliest candidate not earlier than the prior served stop.
5. Allow crossing noon and midnight.
6. Preserve after-midnight values above 24 hours.
7. Reject a row when multiple interpretations remain plausible.

Do not infer by merely assuming all unmarked values are AM.

### Phase G: note handling

Special note codes are semantic metadata, not part of the time.

Examples in the source include notes describing trips that:

- originate at Monrovia shortly before a shown time;
- originate at Wardlow shortly before a shown time;
- end at Monrovia after a shown time;
- end at APU/Citrus.

Represent note codes separately.

### Phase H: validation

For every parsed trip:

- times must be nondecreasing along served stops;
- number of cells must match the timing-point count;
- direction must match station order;
- implausible travel intervals must be flagged;
- route endpoints and short turns must be valid;
- note codes must exist in the notes table.

Generate a report with:

- accepted rows;
- rejected rows;
- ambiguous cells;
- inferred AM/PM transitions;
- rows requiring manual review.

## 13.4 Google Sheets workbook design

Recommended tabs:

### `Metadata`

Columns/fields:

- dataset ID;
- source URL;
- effective date;
- retrieval timestamp;
- source SHA-256;
- parser version;
- review status;
- reviewer;
- review timestamp;
- notes.

### `Stations`

- station key;
- PDF display name;
- column index northbound;
- column index southbound;
- GTFS station mapping;
- active;
- notes.

### `Trips`

- fallback trip key;
- service category;
- direction;
- first served station;
- last served station;
- first time;
- last time;
- note codes;
- parser confidence;
- review status.

### `StopTimes`

- fallback trip key;
- station key;
- stop sequence;
- printed value;
- normalized service seconds;
- normalized display time;
- inferred AM/PM;
- served;
- parser confidence;
- manual correction flag.

### `SpecialNotes`

- code;
- English text;
- Spanish text;
- normalized semantic type;
- offset minutes if applicable.

### `Validation`

- severity;
- entity type;
- entity key;
- rule;
- message;
- parser version;
- resolved;
- resolution note.

### `ManualOverrides`

- entity type;
- entity key;
- field;
- original value;
- override value;
- reason;
- author;
- timestamp;
- active.

Do not overwrite manual overrides during a parser refresh.

## 13.5 Google authentication

Optional automated Sheets publishing can use a Google service account.

Store the JSON credentials only in a GitHub Actions secret such as:

```text
GOOGLE_SERVICE_ACCOUNT_JSON
```

Store the spreadsheet ID separately:

```text
GOOGLE_SHEET_ID
```

Share only the target spreadsheet with the service account's email.

Do not grant broad Drive access.

The workflow should:

1. Parse credentials from the secret in memory or a temporary file.
2. Batch-update the known spreadsheet.
3. Avoid creating a new spreadsheet on each run.
4. Delete the temporary credentials file.
5. Never print the secret.
6. Use masked workflow output.
7. Fail without altering the deployed fallback when Sheets export fails.

## 13.6 Zero-credential fallback

The entire app must work without Google configuration.

Provide:

```bash
python -m scripts.pdf.main \
  --pdf path/to/801.pdf \
  --out build/pdf-backup
```

Outputs:

- normalized CSV files;
- `.xlsx` workbook;
- fallback JSON;
- validation report.

The user can manually upload the workbook to Google Sheets.

## 13.7 Sheet-to-static export

The browser should not query a private Sheet.

Preferred flow:

```text
Google Sheet
    |
GitHub Action with service-account secret
    |
validated JSON export
    |
GitHub Pages
```

If no Google credentials are configured, use the locally parsed and reviewed JSON committed to the repository.

---

# 14. Source precedence and fallback behavior

## 14.1 Scheduled results

Priority:

1. Current generated static GTFS dataset.
2. Previously cached valid static GTFS dataset in the browser, if enabled.
3. Reviewed PDF fallback covering the selected date/service category.
4. Error explaining that no valid schedule is available.

## 14.2 Real-time overlay

Real-time never replaces the static schedule database.

It overlays predictions on exact static trips.

If static GTFS is unavailable but PDF fallback is active:

- do not merge GTFS-Realtime unless a reliable crosswalk exists;
- show scheduled PDF times only;
- label the source as printed timetable fallback.

## 14.3 Freshness policy

Suggested:

- `current`: latest workflow succeeded within 48 hours;
- `aging`: 48–96 hours;
- `stale`: older than 96 hours;
- `outside coverage`: query date is beyond feed coverage.

These thresholds are operational hints, not proof that a schedule is incorrect.

Rail GTFS may change daily, so stale warnings should be visible.

## 14.4 Atomic publishing

Never partially replace production data.

Workflow:

1. Build into a temporary directory.
2. Validate every file.
3. Generate hashes.
4. Generate manifest last.
5. Run frontend contract tests against the temporary directory.
6. Only then copy into the Pages artifact.
7. If any step fails, do not publish.

---

# 15. Frontend product design

## 15.1 Home/search page

Layout:

- app header;
- short description;
- data-freshness banner when needed;
- journey search card;
- recent/favorite searches;
- result section;
- footer attribution.

Journey search fields:

- route selector, initially fixed to A Line but implemented generically;
- origin station combobox;
- swap button;
- destination station combobox;
- service date picker;
- earliest time input;
- search button.

Default values:

- date: today's date in `America/Los_Angeles`;
- time: current Los Angeles time rounded down or up according to a documented rule;
- max results: 5;
- no default origin or destination unless restored from local preferences.

## 15.2 Station combobox

Use shadcn Popover + Command.

Requirements:

- keyboard accessible;
- filters aliases;
- displays route badge;
- excludes the already selected opposite station or explains identical selection;
- supports typing `7th`, `Little Tokyo`, `Rosa Parks`, etc.;
- uses stable station keys.

## 15.3 Result card

Display:

- departure time prominently;
- arrival time;
- origin station name;
- destination station name;
- duration;
- direction/toward terminal;
- scheduled vs live badge;
- delay when available;
- cancellation/skip warnings;
- source label;
- expandable intermediate stops later.

Example:

```text
9:07 AM -> 10:19 AM
1 hr 12 min
A Line southbound toward Downtown Long Beach
Scheduled
```

## 15.4 Loading states

Because files are static and small, loading should be brief, but still implement:

- manifest skeleton;
- route-data skeleton;
- search progress;
- real-time refresh indicator separated from scheduled results.

Do not block scheduled results while real-time fetch is pending.

## 15.5 Empty states

Differentiate:

- no service on selected date;
- no direct trip after selected time;
- origin/destination not on same pattern;
- selected date outside feed coverage;
- schedule source unavailable.

Offer useful adjustments such as earlier time or reverse direction without making false claims.

## 15.6 Diagnostics page

Display:

- application version;
- Git commit;
- manifest schema version;
- data generation time;
- GTFS source hash;
- feed date range;
- selected route ID;
- active real-time provider;
- last real-time response age;
- PDF fallback effective date;
- cached-data status;
- source links;
- validation summary.

Include a `Copy diagnostics` button that copies only non-sensitive information.

## 15.7 About page

Include:

- unofficial-project disclaimer;
- source attribution;
- static-vs-live explanation;
- data limitations;
- privacy statement;
- link to repository;
- effective source timestamps.

## 15.8 Responsive behavior

Primary target:

- phone portrait;
- desktop browser.

Use:

- one-column search card on small screens;
- two-column date/time fields when space allows;
- cards rather than wide tables on phones;
- large tap targets;
- readable departure times.

## 15.9 Visual design

Use a restrained transit-oriented design:

- neutral background;
- A Line color as an accent, sourced from GTFS when sensible;
- official-style line identifiers matching the visual language of the reference files `~/Downloads/lines.jpg` and `~/Downloads/rail.png`, subject to current Metro brand and trademark rules before public launch;
- route-colored rail icons generated/exported with transparent backgrounds, not checkerboard or masked-background artifacts;
- strong time typography;
- clear status badges;
- no excessive animation;
- dark mode optional.

Do not hardcode low-contrast route colors without checking accessibility.

## 15.10 Accessibility

Required:

- semantic headings;
- labels associated with inputs;
- visible focus states;
- complete keyboard operation;
- ARIA live region for result-count updates;
- no color-only status communication;
- sufficient contrast;
- reduced-motion support;
- correct dialog/popover focus management;
- time values available as text, not only icons.

---

# 16. URL and state design

## 16.1 Shareable query

Hash-router example:

```text
#/search?route=a-line&from=del-mar&to=downtown-long-beach&date=2026-08-09&after=09%3A00
```

Parse and validate URL values with Zod.

Invalid URL parameters should be ignored individually rather than crashing the page.

## 16.2 Local storage

Allowed:

- favorite station pairs;
- recent searches;
- display preferences;
- last route.

Do not store:

- credentials;
- precise location history by default;
- raw real-time responses indefinitely.

Version local-storage records:

```ts
interface StoredPreferencesV1 {
  version: 1;
  favorites: FavoriteJourney[];
}
```

Handle migration or reset gracefully.

---

# 17. Caching and offline behavior

## 17.1 Without a service worker

Initial release can rely on normal browser HTTP caching.

Fetch manifest:

```ts
fetch(manifestUrl, { cache: "no-cache" });
```

Fetch content-hashed files normally. Their names change when content changes.

## 17.2 Optional PWA phase

When adding a service worker:

- network-first for `manifest.json`;
- cache-first for content-hashed route files;
- retain one last-known-good data generation;
- show an Offline badge;
- never claim cached real-time data is live;
- provide a `Refresh schedule data` action.

## 17.3 Storage limits

Do not cache all historical GTFS.

Cache:

- current manifest;
- current route catalog;
- current station catalog;
- routes the user opened;
- PDF fallback.

Use storage-estimate APIs only as diagnostics.

---

# 18. GitHub Actions workflows

## 18.1 CI workflow

Triggers:

- pull requests;
- pushes to main.

Jobs:

1. Node setup and `npm ci`.
2. Type check.
3. ESLint.
4. Unit tests.
5. Production build.
6. Python setup.
7. Install pinned Python dependencies.
8. Python tests.
9. Run ingestion against fixtures, not necessarily the live endpoint.
10. Validate generated fixture artifacts.
11. Optional Playwright smoke tests.

## 18.2 Refresh GTFS workflow

Triggers:

```yaml
on:
  schedule:
    - cron: "17 15 * * *"
  workflow_dispatch:
```

`15:17 UTC` is roughly morning in Los Angeles but shifts relative to local time with daylight saving. Exact timing is not guaranteed. The chosen minute avoids the top of the hour.

Recommended workflow outline:

```yaml
name: Refresh Metro GTFS

on:
  schedule:
    - cron: "17 15 * * *"
  workflow_dispatch:

permissions:
  contents: write

concurrency:
  group: refresh-metro-gtfs
  cancel-in-progress: false

jobs:
  refresh:
    runs-on: ubuntu-latest
    timeout-minutes: 20

    steps:
      - uses: actions/checkout@PINNED_SHA
        with:
          fetch-depth: 0

      - uses: actions/setup-python@PINNED_SHA
        with:
          python-version: "3.12"

      - name: Install ingestion dependencies
        run: pip install -r scripts/requirements.txt

      - name: Download, compile, and validate
        run: |
          python -m scripts.gtfs.main \
            --config config/sources.yml \
            --output public/data

      - name: Run data tests
        run: python -m pytest tests/data

      - name: Detect generated changes
        id: changes
        run: |
          if git diff --quiet -- public/data; then
            echo "changed=false" >> "$GITHUB_OUTPUT"
          else
            echo "changed=true" >> "$GITHUB_OUTPUT"
          fi

      - name: Commit generated data
        if: steps.changes.outputs.changed == 'true'
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add public/data
          git commit -m "data: refresh Metro rail GTFS"
          git push
```

Production hardening:

- pin actions to SHAs;
- add retry logic only for transient download failures;
- do not commit when only a volatile `generatedAt` value changes and the source content is identical;
- add a workflow summary;
- upload validation logs on failure;
- protect against a malformed feed replacing valid data.

## 18.3 Avoiding meaningless daily commits

The generator should compare source hash.

Policy:

- If source SHA is identical, exit successfully without modifying tracked files.
- If source differs but compiled A Line data is identical, update provenance only if desired; preferably avoid a commit unless meaningful route data changed.
- If feed range changes, commit.
- If service calendar changes, commit.
- If stop/trip data changes, commit.

This keeps history useful.

## 18.4 Deploy workflow

Trigger on pushes affecting:

- `src/**`;
- `public/**`;
- package manifests;
- Vite config;
- workflow itself.

Build and deploy with Pages actions.

Do not deploy directly from the scheduled ingestion job unless that simplifies atomicity. Either pattern is acceptable, but avoid duplicate deployments.

## 18.5 PDF backup workflow

Prefer manual trigger because printed timetables change infrequently:

```yaml
on:
  workflow_dispatch:
    inputs:
      pdf_url:
        description: "Metro timetable PDF URL"
        required: true
      effective_date:
        description: "YYYY-MM-DD"
        required: true
```

Steps:

- download PDF;
- parse;
- validate;
- create Excel and CSV artifacts;
- optionally update Sheet;
- generate fallback JSON;
- require validation success;
- commit reviewed data only under an explicit review process.

Automatic parsing should not automatically mark a new timetable as reviewed.

## 18.6 Scheduled-workflow inactivity

Document in `docs/operations.md`:

- GitHub can disable scheduled workflows in public repositories after prolonged inactivity.
- Check the Actions tab if data stops updating.
- Re-enable the workflow manually or modify the cron schedule in a commit.
- The app's freshness banner is the user-facing detection mechanism.

---

# 19. Python ingestion implementation

## 19.1 Dependencies

Keep dependencies minimal and pinned.

Possible requirements:

```text
httpx
pydantic
PyYAML
pytest
pdfplumber
openpyxl
google-auth
google-api-python-client
```

Use standard-library `csv` and `zipfile` unless pandas provides a measured benefit.

Do not install a full GTFS database framework unless it clearly reduces complexity without introducing a server assumption.

## 19.2 Command interface

```bash
python -m scripts.gtfs.main \
  --source-url https://.../gtfs_rail.zip \
  --route a-line \
  --output public/data \
  --strict
```

Useful options:

- `--input-zip` for fixtures/local debugging;
- `--source-url`;
- `--output`;
- `--route`;
- `--strict`;
- `--keep-temp`;
- `--write-debug`;
- `--expected-source-sha`;
- `--skip-download-if-unchanged`.

## 19.3 Deterministic output

Generated JSON must be deterministic for identical input:

- stable sorting;
- stable key order if practical;
- no volatile timestamps inside content-hashed route files;
- normalized line endings;
- compact JSON for deployment;
- pretty JSON optionally in debug output.

Put volatile generation metadata in the manifest, and avoid regenerating it when source content is unchanged.

## 19.4 Atomic writes

Write each output to a temporary filename, flush, and rename.

Never leave half-written JSON after a canceled workflow.

## 19.5 Validation severity

- `ERROR`: cannot publish.
- `WARNING`: publish only if rule explicitly permits.
- `INFO`: diagnostic.

Example errors:

- route not found;
- no trips;
- no active service dates;
- malformed time;
- unknown stop;
- route directions cannot be mapped;
- generated file fails schema.

Warnings:

- route color changed;
- station display name changed;
- a new short-turn pattern appeared;
- a trip lacks a headsign.

---

# 20. TypeScript implementation details

## 20.1 Strict compiler settings

Enable:

- `strict`;
- `noUncheckedIndexedAccess`;
- `exactOptionalPropertyTypes`;
- `noImplicitOverride`;
- `useUnknownInCatchVariables`.

Do not suppress broad classes of errors to make generated-data handling easier.

## 20.2 Data client

```ts
class StaticDataClient {
  async loadManifest(signal?: AbortSignal): Promise<DataManifest>;
  async loadRoute(slug: string, signal?: AbortSignal): Promise<CompiledRouteData>;
  async loadCalendar(signal?: AbortSignal): Promise<CompiledCalendar>;
  async loadStations(signal?: AbortSignal): Promise<StationCatalog>;
}
```

Requirements:

- URL resolution using base URL;
- response status checking;
- Zod parsing;
- deduplicated in-flight requests;
- clear custom errors;
- optional retry for transient failures;
- no infinite retries for schema failures.

## 20.3 Error types

```ts
class DataFetchError extends Error {
  status?: number;
  url: string;
}

class DataSchemaError extends Error {
  issues: z.ZodIssue[];
}

class QueryValidationError extends Error {}

class RealtimeUnavailableError extends Error {}
```

Map internal errors to rider-friendly messages.

## 20.4 Time formatting

Create separate functions:

```ts
formatServiceTime(seconds: number): string;
formatDuration(seconds: number): string;
serviceTimeToCivilDateTime(serviceDate: string, seconds: number): Date;
```

`formatServiceTime(86760)` should display `12:06 AM` while retaining information that it belongs to the previous service day where needed.

Use `Intl.DateTimeFormat` with `America/Los_Angeles`.

## 20.5 Avoid Date parsing traps

Do not rely on:

```ts
new Date("2026-08-03")
```

because date-only strings can be interpreted as UTC.

Use explicit parsing or a temporal/date library and maintain the service-date string.

## 20.6 Search performance

Start with clear code. Add indexes only after a benchmark.

Target:

- manifest load under typical broadband: near-instant;
- route dataset compressed size preferably below 1 MB for one route;
- query execution under 50 ms on a normal phone after data load.

---

# 21. Testing strategy

## 21.1 Python unit tests

Test:

- GTFS time parsing;
- BOM CSV;
- route discovery;
- station grouping;
- service calendar exceptions;
- trip pattern construction;
- after-midnight times;
- malformed ZIP;
- missing files;
- deterministic hash output;
- atomic publishing;
- PDF token classification;
- PDF AM/PM inference;
- PDF note parsing;
- Google Sheet row generation.

## 21.2 Golden data fixtures

Create tiny synthetic GTFS feeds.

### `minimal-valid`

- one agency;
- one route;
- two directions;
- three stations;
- weekday and weekend service.

### `overnight-times`

- departures at `23:55`, `24:10`, and `25:05`.

### `calendar-exceptions`

- weekday holiday removed;
- Sunday service added.

### `short-turn`

- one full trip;
- one trip ending early.

### `skipped-stop`

- express/skip behavior.

Expected compiled JSON should be checked into fixtures and compared exactly.

## 21.3 TypeScript unit tests

Test:

- active service IDs;
- station-pair direction;
- direct-trip lookup;
- sort order;
- duration;
- after-midnight query;
- fallback selection;
- stale data labels;
- real-time delay merge;
- cancellation;
- invalid manifest;
- base-path URL generation.

## 21.4 Component tests

Test:

- station combobox keyboard behavior;
- form validation;
- swap button;
- result cards;
- empty states;
- stale banner;
- real-time unavailable state;
- diagnostics rendering.

## 21.5 End-to-end smoke tests

At minimum:

1. Load deployed-style build under a non-root base path.
2. Select origin and destination.
3. Search a known fixture date/time.
4. Verify result.
5. Reload a shareable URL.
6. Simulate offline mode after initial load if PWA is enabled.
7. Simulate failed real-time endpoint while static results remain.

## 21.6 Live contract tests

Live GTFS tests should run in the scheduled workflow, not necessarily on every pull request.

Check:

- source downloads;
- ZIP opens;
- required files exist;
- A Line route discovered;
- expected terminal station names are present or a controlled-change alert is raised;
- at least one future service date exists;
- generated trip count is plausible.

Do not hard-code an exact trip count forever. Use broad sanity ranges and change reports.

---

# 22. Security

## 22.1 Browser

- No secrets.
- No unsanitized HTML.
- No `dangerouslySetInnerHTML` for source content.
- Validate all remote JSON.
- Restrict remote calls to configured official origins.
- Use `rel="noopener noreferrer"` for external links.
- Add a conservative content-security-policy meta tag where compatible with the app.
- Do not log full external responses in production.

## 22.2 GitHub Actions

- Least-privilege permissions.
- Pin actions by SHA.
- Do not run untrusted pull-request code with write secrets.
- Google credentials only in workflows not triggered by forks.
- Never echo secrets.
- Use temporary credential files with restrictive permissions.
- Validate downloaded archives before extraction.
- Prevent ZIP-slip paths when extracting.
- Set timeouts.
- Review dependency updates.

## 22.3 Supply chain

- Commit lockfiles.
- Use Dependabot.
- Run `npm audit` as informational unless policy defines failure thresholds.
- Pin Python dependencies with hashes if feasible.
- Avoid obscure packages for simple CSV work.

---

# 23. Reliability and operations

## 23.1 Last-known-good policy

A failed refresh must leave the current deployed site untouched.

Preserve:

- latest valid generated dataset;
- latest valid PDF fallback;
- validation logs as workflow artifacts;
- source hash history in Git commits.

## 23.2 Workflow summary

Each refresh should write a GitHub Actions summary:

```text
Metro Rail GTFS refresh

Source SHA: ...
Downloaded: ...
A Line route_id: ...
Trips compiled: ...
Patterns: ...
Stations: ...
Service date range: ...
Warnings: ...
Generated size: ...
Changed: yes/no
```

## 23.3 Failure notification

At minimum:

- failed workflow visible in Actions;
- README badge;
- stale-data banner in app.

Optional:

- create/update one GitHub issue on repeated scheduled failure;
- avoid creating a new issue every day.

## 23.4 Rollback

Because generated data is versioned in Git:

1. Identify the last good commit.
2. Revert the bad generated-data commit.
3. Push.
4. Pages redeploys.

The deployment workflow should also support manual dispatch from a chosen commit.

---

# 24. Performance and data-size strategy

## 24.1 Do not deploy the raw ZIP

The raw rail feed is not needed by the browser.

Deploy only:

- compact route metadata;
- station metadata;
- active calendar data;
- selected route trips;
- optional shapes at reduced precision;
- backup timetable.

## 24.2 Compression

GitHub Pages/web infrastructure will generally serve compressed assets, but verify.

Compact JSON by:

- numeric service seconds;
- deduplicated patterns;
- short property names only if measured and documented;
- route-level sharding;
- omitting unused GTFS columns.

Prefer maintainability before custom binary formats.

## 24.3 Future binary options

Only if JSON becomes too large:

- MessagePack;
- Protocol Buffers;
- Apache Arrow;
- custom typed-array format.

These add complexity and are unnecessary for the A Line MVP.

---

# 25. Data discrepancy analysis

A useful later workflow compares GTFS against the PDF timing points.

## 25.1 Crosswalk

Create a mapping:

```text
PDF timing-point station -> GTFS station group
```

## 25.2 Comparison

For each PDF fallback trip:

1. Find candidate GTFS trips on the same service category and direction.
2. Compare timing-point sequences.
3. Compare times within a tolerance.
4. Match short-turn notes.
5. Produce:
   - exact matches;
   - likely matches;
   - GTFS-only trips;
   - PDF-only trips;
   - time discrepancies.

Do not automatically overwrite either source based on this report.

## 25.3 UI use

Diagnostics can display:

```text
Static GTFS and printed timetable agree for 98.7% of compared timing points.
```

Only display such a statistic when the comparison methodology is implemented and documented.

---

# 26. Licensing, attribution, and disclaimer

The GTFS specification is an open specification published under Apache 2.0, but the application must also respect LA Metro's data terms.

Before public launch:

- review Metro's current Terms & Conditions;
- preserve source attribution;
- link to Metro;
- state the app is unofficial;
- state times are not guaranteed;
- state users should check official service advisories;
- do not use Metro branding in a way that implies endorsement.

Suggested footer:

```text
Unofficial transit schedule tool. Schedule and real-time data are provided by
LA Metro and may change without notice. This project is not affiliated with or
endorsed by LA Metro.
```

Do not copy Metro trademarks into the app icon without permission.

---

# 27. Implementation phases for Codex

## Phase 0: Repository bootstrap

Tasks:

- initialize Vite React TypeScript;
- configure Tailwind;
- initialize shadcn/ui;
- configure ESLint and tests;
- configure GitHub Pages base path;
- add a placeholder app shell;
- add CI.

Acceptance:

- `npm ci`;
- `npm run lint`;
- `npm run typecheck`;
- `npm test`;
- `npm run build`;
- all succeed.

## Phase 1: Domain types and fixture data

Tasks:

- define manifest, station, route, calendar, trip types;
- create Zod schemas;
- create fixture JSON;
- implement static-data client;
- implement diagnostics display.

Acceptance:

- fixture data loads;
- invalid fixture is rejected;
- app works under non-root base path.

## Phase 2: Core schedule query

Tasks:

- service-time parser/formatter;
- active-service evaluator;
- station-pair matching;
- direct-trip query;
- after-midnight tests.

Acceptance:

- fixture journey queries return expected results;
- no React dependency in domain modules.

## Phase 3: Search UI

Tasks:

- station comboboxes;
- date/time inputs;
- swap;
- results;
- empty/error/loading states;
- shareable URL.

Acceptance:

- keyboard-only use works;
- query survives reload through URL.

## Phase 4: GTFS downloader/parser

Tasks:

- Python CLI;
- safe ZIP extraction;
- CSV models;
- route discovery;
- station grouping;
- service parsing;
- trip filtering.

Acceptance:

- synthetic feeds compile;
- clear errors for malformed feeds.

## Phase 5: GTFS compiler and manifest

Tasks:

- deterministic route JSON;
- content hashes;
- manifest;
- provenance;
- validation report.

Acceptance:

- identical source produces byte-identical route files;
- manifest resolves all artifacts;
- browser loads generated output.

## Phase 6: Live Metro rail feed integration in Actions

Tasks:

- download official rail ZIP;
- compile A Line;
- validate terminal and service coverage;
- measure output size.

Acceptance:

- A Line search works against current official data;
- no manual route ID hardcoding beyond documented matching config.

## Phase 7: GitHub Pages deployment

Tasks:

- custom Pages workflow;
- path/base tests;
- source attribution and About page.

Acceptance:

- public Pages URL works;
- direct refresh works with chosen router strategy;
- data files load.

## Phase 8: Scheduled GTFS refresh

Tasks:

- daily workflow;
- source hashing;
- commit only on meaningful changes;
- action summary;
- last-known-good behavior.

Acceptance:

- manual dispatch works;
- unchanged source creates no commit;
- malformed source does not deploy.

## Phase 9: PDF parser

Tasks:

- word-coordinate inspection;
- section detection;
- station columns;
- rows;
- AM/PM inference;
- notes;
- validation;
- CSV/XLSX/JSON.

Acceptance:

- initial Line 801 PDF parses;
- every ambiguous row is reported;
- no OCR required.

## Phase 10: Google Sheets backup

Tasks:

- optional service-account export;
- batch updates;
- tabs/schema;
- manual overrides;
- secret-safe workflow.

Acceptance:

- app still works with no Google secrets;
- configured workflow updates only the intended Sheet;
- credentials never appear in logs.

## Phase 11: Fallback selection

Tasks:

- deploy reviewed fallback JSON;
- source precedence;
- date coverage;
- fallback badges.

Acceptance:

- simulated GTFS failure uses reviewed PDF fallback;
- real-time is not incorrectly merged with fallback trips.

## Phase 12: Real-time feasibility spike

Tasks:

- test `api.metro.net`;
- browser CORS;
- response schema;
- trip/stop ID joins;
- rate behavior;
- document findings.

Acceptance:

- either implement keyless provider with tests;
- or explicitly keep real-time disabled with a clear reason.

## Phase 13: Optional PWA

Tasks:

- network-first manifest;
- immutable data caching;
- offline badge;
- update flow.

Acceptance:

- cached schedule works offline;
- stale real-time is never presented as live.

---

# 28. Definition of done for the MVP

The MVP is complete when:

- the repository is public and hosted on GitHub Pages;
- no traditional server exists;
- no Cloudflare service exists;
- no paid dependency is required;
- current A Line static GTFS is downloaded and compiled by GitHub Actions;
- users can query direct trips between A Line stations;
- weekday/weekend/holiday exceptions are evaluated from GTFS;
- after-midnight GTFS times are handled;
- data freshness and source are visible;
- a failed refresh preserves the previous good deployment;
- PDF fallback data can be generated;
- Google Sheets integration is optional;
- no API key is in browser code;
- tests cover core calendar and trip logic;
- the app is accessible on mobile and desktop;
- source attribution and disclaimer are present.

---

# 29. Suggested package scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "typecheck": "tsc -b --pretty false",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "data:gtfs": "python -m scripts.gtfs.main --output public/data",
    "data:pdf": "python -m scripts.pdf.main",
    "check": "npm run lint && npm run typecheck && npm test && npm run build"
  }
}
```

Codex should adjust commands to the generated project and package manager.

---

# 30. Initial Codex CLI prompt

Use the following prompt after placing this document in the repository:

```text
Read la-metro-serverless-gtfs-app-design.md in full and treat it as the
controlling architecture.

Inspect the current repository and tell me:
1. what already exists,
2. which implementation phase we are in,
3. the smallest useful next batch of work,
4. any conflicts between the repository and the specification.

Then implement only Phase 0 unless it is already complete. The result must be
a React + TypeScript + Vite + Tailwind + shadcn/ui static application that
builds for GitHub Pages. Do not add a backend server, Cloudflare, Vercel,
Netlify, Firebase, Supabase, or any paid service. Do not add real-time API keys
to browser code.

Run lint, type checking, tests, and a production build. Report exact commands
and results. Make no unrelated changes.
```

Prompt for the ingestion phase:

```text
Implement the next incomplete GTFS-ingestion phase from
la-metro-serverless-gtfs-app-design.md.

Use Python for build-time ingestion and static JSON for the browser. Do not
introduce SQLite or a runtime server. Begin with synthetic fixtures and tests.
Keep IDs as strings, support GTFS times over 24:00:00, apply calendar_dates
exceptions correctly, and make generated output deterministic.

Do not access Google Sheets or real-time APIs in this phase. Run all tests and
show the generated fixture manifest.
```

Prompt for the real-time spike:

```text
Perform only the real-time feasibility spike described in
la-metro-serverless-gtfs-app-design.md. Do not place any Swiftly key in the
browser or repository.

Test candidate official Metro endpoints from a real browser context for CORS,
authentication, response stability, timestamps, and compatibility with the
current static GTFS trip_id and stop_id values. Record findings in
docs/realtime-provider-spike.md.

If the endpoint is not keyless and browser-compatible, do not implement a
workaround and do not add a proxy service. Keep scheduled lookup functional.
```

---

# 31. Open questions that must be resolved by evidence

These questions should not block Phase 0 through the static GTFS MVP.

1. Does the current public `api.metro.net` endpoint allow CORS from GitHub Pages?
2. Are its rail trip IDs identical to the current downloaded rail GTFS?
3. Does the public endpoint have documented rate limits?
4. Is route code `801` still the correct API route code for the A Line, or should it be discovered another way?
5. Does the current timetable PDF contain all timing-point rows in extractable text with stable coordinates?
6. Which exact PDF station labels map to current parent stations and platform stop IDs?
7. Should Saturday and Sunday/holiday fallback schedules be separate if the PDF combines them?
8. Does the owner want historical GTFS snapshots, or only the current schedule?
9. Should the app initially support only the A Line or compile all rail lines while exposing only A Line UI?
10. Does Google Sheets remain desirable after normalized CSV/XLSX and Git history provide persistence?

Record answers in ADRs or project documentation. Do not make silent assumptions.

---

# 32. Recommended initial scope choices

To avoid overbuilding:

- Compile only the A Line in the first working release.
- Preserve generic route abstractions.
- Support direct trips only.
- Use HashRouter.
- Use scheduled GTFS only.
- Display a real-time unavailable label only where appropriate; do not clutter every card.
- Parse the PDF after static GTFS search works.
- Add Google Sheets only after local XLSX/CSV export is correct.
- Add PWA behavior after cache correctness is tested.
- Add all rail lines after the A Line is stable.

---

# 33. Source references

These links are included for implementation verification. Re-check them when coding because external documentation can change.

## LA Metro

- Static GTFS documentation:  
  `https://developer.metro.net/gtfs-schedule-data/`

- Metro rail GTFS project:  
  `https://gitlab.com/LACMTA/gtfs_rail`

- Current documented rail GTFS ZIP:  
  `https://gitlab.com/LACMTA/gtfs_rail/raw/master/gtfs_rail.zip`

- Metro real-time API documentation:  
  `https://developer.metro.net/api/`

- Metro API site:  
  `https://api.metro.net/`

- Metro OpenAPI schema:  
  `https://api.metro.net/openapi.json`

- Initial A Line timetable PDF:  
  `https://cdn.beta.metro.net/wp-content/uploads/2025/09/17124631/801_TT_09-21-25.pdf`

## GTFS

- GTFS Schedule reference:  
  `https://gtfs.org/documentation/schedule/reference/`

- GTFS Realtime reference:  
  `https://gtfs.org/documentation/realtime/reference/`

## GitHub

- GitHub Pages overview:  
  `https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages`

- GitHub Pages limits:  
  `https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits`

- Custom Pages workflows:  
  `https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages`

- Scheduled workflow behavior:  
  `https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows`

## Frontend

- Vite environment variables and secret warning:  
  `https://vite.dev/guide/env-and-mode`

- Tailwind with Vite:  
  `https://tailwindcss.com/docs/installation/using-vite`

- shadcn/ui with Vite:  
  `https://ui.shadcn.com/docs/installation/vite`

## Google Sheets

- Sheets API reference:  
  `https://developers.google.com/workspace/sheets/api/reference/rest`

- Sheets API usage limits:  
  `https://developers.google.com/workspace/sheets/api/limits`

---

# 34. Final architecture statement

The final system is intentionally simple at runtime:

```text
GitHub Pages serves files.
The browser performs schedule queries.
GitHub Actions refreshes those files.
GTFS supplies the authoritative schedule.
The PDF and Google Sheet provide an independent backup.
Real-time is used only when an official keyless endpoint can be called safely
from the browser.
```

This design meets the central constraint: it is serverless in the practical sense, free under the relevant public-repository allowances, does not use Cloudflare, and does not require a database server.

The most important discipline is to keep the static scheduled experience complete and trustworthy without real-time. Real-time should improve a result when available, never become a fragile requirement that forces the project into secret-bearing server infrastructure.
