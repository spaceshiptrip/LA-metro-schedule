import type { ZodSchema } from "zod";
import { manifestSchema, type Manifest } from "../schemas/manifest";
import {
  compiledRouteDataSchema,
  routeCatalogSchema,
  type CompiledRouteData,
  type RouteCatalog,
} from "../schemas/route";
import { stationCatalogSchema, type StationCatalog } from "../schemas/station";

const manifestPath = "data/manifest.json";

export class StaticDataClientError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "StaticDataClientError";
  }
}

export function resolveStaticDataUrl(path: string, baseUrl = import.meta.env.BASE_URL) {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const normalizedPath = path.replace(/^\/+/, "");

  return new URL(normalizedPath, `${window.location.origin}${normalizedBase}`).toString();
}

async function fetchValidatedJson<T>(path: string, schema: ZodSchema<T>): Promise<T> {
  const url = resolveStaticDataUrl(path);
  let response: Response;

  try {
    response = await fetch(url, { cache: path === manifestPath ? "no-cache" : "default" });
  } catch (error) {
    throw new StaticDataClientError(`Unable to fetch static data from ${url}.`, error);
  }

  if (!response.ok) {
    throw new StaticDataClientError(`Static data request failed: ${response.status} ${response.statusText}.`);
  }

  try {
    return schema.parse(await response.json());
  } catch (error) {
    throw new StaticDataClientError(`Static data validation failed for ${path}.`, error);
  }
}

export async function loadManifest() {
  return fetchValidatedJson(manifestPath, manifestSchema);
}

export async function loadRouteCatalog(manifest: Manifest): Promise<RouteCatalog> {
  return fetchValidatedJson(manifest.routeCatalogPath, routeCatalogSchema);
}

export async function loadStationCatalog(manifest: Manifest): Promise<StationCatalog> {
  return fetchValidatedJson(manifest.stationCatalogPath, stationCatalogSchema);
}

export async function loadCompiledRoute(path: string): Promise<CompiledRouteData> {
  return fetchValidatedJson(path, compiledRouteDataSchema);
}
