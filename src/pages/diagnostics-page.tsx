import { useEffect, useState } from "react";
import { loadManifest, loadRouteCatalog, loadStationCatalog } from "../lib/api/static-data-client";
import type { Manifest } from "../lib/schemas/manifest";

interface DiagnosticsState {
  manifest: Manifest | null;
  routeCount: number | null;
  stationCount: number | null;
  error: string | null;
}

export function DiagnosticsPage() {
  const [state, setState] = useState<DiagnosticsState>({
    manifest: null,
    routeCount: null,
    stationCount: null,
    error: null,
  });

  useEffect(() => {
    let ignore = false;

    async function loadDiagnostics() {
      try {
        const manifest = await loadManifest();
        const [routeCatalog, stationCatalog] = await Promise.all([
          loadRouteCatalog(manifest),
          loadStationCatalog(manifest),
        ]);

        if (!ignore) {
          setState({
            manifest,
            routeCount: routeCatalog.routes.length,
            stationCount: stationCatalog.stations.length,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setState({
            manifest: null,
            routeCount: null,
            stationCount: null,
            error: error instanceof Error ? error.message : "Unable to load diagnostics.",
          });
        }
      }
    }

    void loadDiagnostics();

    return () => {
      ignore = true;
    };
  }, []);

  const diagnostics = [
    ["App version", import.meta.env.VITE_APP_VERSION ?? "0.0.0"],
    ["Base path", import.meta.env.BASE_URL],
    ["Dataset", state.manifest?.datasetId ?? "Loading"],
    ["Generated", state.manifest?.generatedAt ?? "Loading"],
    ["Schedule source", state.manifest?.source.label ?? "Loading"],
    ["Coverage", state.manifest ? `${state.manifest.serviceDateRange.start} to ${state.manifest.serviceDateRange.end}` : "Loading"],
    ["Routes", state.routeCount === null ? "Loading" : String(state.routeCount)],
    ["Stations", state.stationCount === null ? "Loading" : String(state.stationCount)],
    ["Real-time provider", "Not configured"],
  ];

  return (
    <section className="grid gap-4">
      <h1 className="text-3xl font-semibold">Diagnostics</h1>
      {state.error ? (
        <p className="max-w-2xl rounded border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {state.error}
        </p>
      ) : null}
      <dl className="grid max-w-2xl overflow-hidden rounded border border-border bg-surface">
        {diagnostics.map(([label, value]) => (
          <div className="grid gap-1 border-b border-border p-4 last:border-b-0 sm:grid-cols-2" key={label}>
            <dt className="font-medium">{label}</dt>
            <dd className="text-muted-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
