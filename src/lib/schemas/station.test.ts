import { describe, expect, it } from "vitest";
import stationFixture from "../../../public/data/catalog/stations.fixture.json";
import { stationCatalogSchema } from "./station";

describe("stationCatalogSchema", () => {
  it("accepts the Phase 1 station fixture", () => {
    const catalog = stationCatalogSchema.parse(stationFixture);

    expect(catalog.stations.map((station) => station.key)).toContain("downtown-long-beach");
  });
});
