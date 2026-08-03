import { describe, expect, it } from "vitest";
import routeFixture from "../../../public/data/routes/a-line/route.fixture.json";
import { compiledRouteDataSchema } from "../schemas/route";
import { findDirectTrips } from "./trip-query";

const route = compiledRouteDataSchema.parse(routeFixture);

describe("findDirectTrips", () => {
  it("finds direct fixture trips after the selected time", () => {
    const results = findDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(results.map((result) => result.tripId)).toEqual([
      "fixture-a-line-southbound-0907",
      "fixture-a-line-southbound-0937",
    ]);
  });

  it("supports reverse direction trips", () => {
    const results = findDirectTrips(route, {
      originStationKey: "downtown-long-beach",
      destinationStationKey: "del-mar",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(results[0]?.directionLabel).toBe("Northbound");
  });
});
