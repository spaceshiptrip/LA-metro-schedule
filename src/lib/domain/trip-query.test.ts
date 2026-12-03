import { describe, expect, it } from "vitest";
import routeFixture from "../../../public/data/routes/a-line/route.fixture.json";
import { compiledRouteDataSchema } from "../schemas/route";
import { findDirectTrips, queryDirectTrips } from "./trip-query";

const route = compiledRouteDataSchema.parse(routeFixture);

describe("findDirectTrips", () => {
  it("finds direct fixture trips after the selected time", () => {
    const results = findDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
      maxResults: 2,
    });

    expect(results.map((result) => result.tripId)).toEqual([
      "fixture-a-line-southbound-0907",
      "fixture-a-line-southbound-0937",
    ]);
    expect(results[0]).toMatchObject({
      routeId: "801",
      routeShortName: "A",
      routeLongName: "A Line",
      routeMode: "Rail",
      transferCount: 0,
    });
    expect(results[0].segments).toHaveLength(1);
    expect(results[0].segments[0]).toMatchObject({
      routeShortName: "A",
      routeMode: "Rail",
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
    });
    expect(results[0].stops.map((stop) => stop.stationKey)).toEqual([
      "del-mar",
      "7th-street-metro-center",
      "downtown-long-beach",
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

  it("falls back to direction label when GTFS headsign is blank", () => {
    const routeWithBlankHeadsign = {
      ...route,
      trips: [{ ...route.trips[0], headsign: "" }],
    };

    const results = findDirectTrips(routeWithBlankHeadsign, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
      maxResults: 1,
    });

    expect(results[0]?.toward).toBe("Southbound");
  });

  it("excludes short-turn trips that do not reach the destination", () => {
    const results = findDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 10 * 60 * 60,
    });

    expect(results.map((result) => result.tripId)).toEqual(["fixture-a-line-overnight-2355"]);
  });

  it("supports after-midnight service times", () => {
    const results = findDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 23 * 60 * 60 + 50 * 60,
    });

    expect(results[0]?.scheduledArrival).toBe(90420);
  });

  it("excludes trips where the destination does not allow drop-off", () => {
    const results = findDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 11 * 60 * 60,
    });

    expect(results.map((result) => result.tripId)).toEqual(["fixture-a-line-overnight-2355"]);
  });
});

describe("queryDirectTrips", () => {
  it("allows queries on the first covered date", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome.status).toBe("ok");
  });

  it("treats the last covered date as covered even when service is inactive", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-09",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "no-service-on-date" });
  });

  it("returns outside coverage for dates before the feed range", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-02",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "outside-coverage" });
  });

  it("returns outside coverage for dates beyond the feed range", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-10",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "outside-coverage" });
  });

  it("returns same station before route validation", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "del-mar",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "same-station" });
  });

  it("returns station not on route for unknown station keys", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "not-a-station",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "station-not-on-route" });
  });

  it("returns no service when the date is covered but inactive", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-09",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "no-service-on-date" });
  });

  it("returns no direct trip for station order mismatches", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-08",
      earliestDeparture: 9 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "no-direct-trip" });
  });

  it("returns no trip after time when earlier direct trips exist", () => {
    const outcome = queryDirectTrips(route, {
      originStationKey: "del-mar",
      destinationStationKey: "downtown-long-beach",
      serviceDate: "2026-08-03",
      earliestDeparture: 26 * 60 * 60,
    });

    expect(outcome).toMatchObject({ status: "empty", reason: "no-trip-after-time" });
  });
});
