import { afterEach, describe, expect, it, vi } from "vitest";
import { loadManifest, resolveStaticDataUrl, StaticDataClientError } from "./static-data-client";

describe("resolveStaticDataUrl", () => {
  it("resolves data paths under a non-root base path", () => {
    expect(resolveStaticDataUrl("data/manifest.json", "/LA-metro-schedule/")).toBe(
      "http://localhost:3000/LA-metro-schedule/data/manifest.json",
    );
  });
});

describe("loadManifest", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("validates fetched manifest JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          schemaVersion: 1,
          datasetId: "test",
          generatedAt: "2026-08-03T17:45:00.000Z",
          source: {
            id: "fixture",
            label: "Fixture",
            url: "https://example.com/gtfs.zip",
            retrievedAt: "2026-08-03T17:45:00.000Z",
          },
          serviceDateRange: {
            start: "2026-08-03",
            end: "2026-08-09",
          },
          routeCatalogPath: "data/catalog/routes.fixture.json",
          stationCatalogPath: "data/catalog/stations.fixture.json",
          routes: [],
        }),
      ),
    );

    await expect(loadManifest()).resolves.toMatchObject({ datasetId: "test" });
  });

  it("wraps schema failures in a static data client error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ schemaVersion: 1 })));

    await expect(loadManifest()).rejects.toBeInstanceOf(StaticDataClientError);
  });
});
