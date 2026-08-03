import { describe, expect, it } from "vitest";
import fixtureManifest from "../../../public/data/manifest.json";
import { manifestSchema } from "./manifest";

describe("manifestSchema", () => {
  it("accepts the Phase 1 fixture manifest", () => {
    expect(manifestSchema.parse(fixtureManifest).datasetId).toBe("fixture-a-line-2026-08-03");
  });

  it("rejects invalid manifest JSON", () => {
    expect(() =>
      manifestSchema.parse({
        schemaVersion: 1,
        datasetId: "",
        generatedAt: "not-a-date",
        routes: [],
      }),
    ).toThrow();
  });
});
