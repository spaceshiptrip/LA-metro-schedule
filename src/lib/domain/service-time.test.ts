import { describe, expect, it } from "vitest";
import { formatDuration, formatServiceTime, parseClockTime } from "./service-time";

describe("service-time", () => {
  it("parses HH:mm input into service seconds", () => {
    expect(parseClockTime("09:07")).toBe(32820);
  });

  it("formats service seconds for display", () => {
    expect(formatServiceTime(32820)).toBe("9:07 AM");
  });

  it("formats durations", () => {
    expect(formatDuration(4320)).toBe("1 hr 12 min");
  });
});
