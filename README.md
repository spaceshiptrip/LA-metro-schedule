# LA Metro Schedule

Static GitHub Pages application for querying LA Metro rail schedules from compiled GTFS data.

The current implementation is Phase 0 repository bootstrap for the architecture documented in [NOTES.md](./NOTES.md). The app must remain a static browser application: no backend server, no paid database, and no browser-bundled secrets.

## Development

```bash
npm ci
npm run dev
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Data Sources

- Primary schedule source: LA Metro static rail GTFS.
- Initial reference timetable: `docs/A-Line-Metro-09-21-25.pdf`.
- Optional real-time sources require a separate verification spike before use.

This project is unofficial and is not affiliated with or endorsed by LA Metro.
