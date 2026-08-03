import { describe, expect, it } from "vitest";
import routeFixture from "../../../public/data/routes/a-line/route.fixture.json";
import { compiledRouteDataSchema } from "./route";

describe("compiledRouteDataSchema", () => {
  it("accepts the Phase 1 route fixture", () => {
    const route = compiledRouteDataSchema.parse(routeFixture);

    expect(route.slug).toBe("a-line");
    expect(route.trips).toHaveLength(3);
  });
});
