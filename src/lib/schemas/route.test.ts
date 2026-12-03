import { describe, expect, it } from "vitest";
import routeFixture from "../../../public/data/routes/a-line/route.fixture.json";
import { compiledRouteDataSchema } from "./route";

describe("compiledRouteDataSchema", () => {
  it("accepts the Phase 1 route fixture", () => {
    const route = compiledRouteDataSchema.parse(routeFixture);

    expect(route.slug).toBe("a-line");
    expect(route.trips).toHaveLength(6);
  });

  it("allows blank GTFS trip headsigns from live Metro data", () => {
    const route = compiledRouteDataSchema.parse({
      ...routeFixture,
      trips: [{ ...routeFixture.trips[0], headsign: "" }],
    });

    expect(route.trips[0].headsign).toBe("");
  });
});
