import { describe, expect, it } from "vitest";
import fixtureManifest from "../../../public/data/manifest.json";
import { manifestSchema } from "./manifest";

describe("manifestSchema", () => {
  it("accepts the checked-in static data manifest", () => {
    expect(manifestSchema.parse(fixtureManifest).datasetId).toMatch(/^(fixture|gtfs)-a-line-/);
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
