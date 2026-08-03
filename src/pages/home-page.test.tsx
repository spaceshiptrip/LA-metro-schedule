import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import routeFixture from "../../public/data/routes/a-line/route.fixture.json";
import stationFixture from "../../public/data/catalog/stations.fixture.json";
import manifestFixture from "../../public/data/manifest.json";
import { HomePage } from "./home-page";

function responseForUrl(url: string) {
  if (url.endsWith("/data/manifest.json")) {
    return Response.json(manifestFixture);
  }

  if (url.endsWith("/data/catalog/stations.fixture.json")) {
    return Response.json(stationFixture);
  }

  if (url.endsWith("/data/routes/a-line/route.fixture.json")) {
    return Response.json(routeFixture);
  }

  return new Response(null, { status: 404 });
}

describe("HomePage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => responseForUrl(url)));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("searches fixture trips and clears stale results when criteria change", async () => {
    render(<HomePage />);

    await screen.findByText("Schedule fixture loaded");

    fireEvent.click(screen.getByRole("button", { name: /search/i }));

    await screen.findByText("3 trips found");
    expect(await screen.findAllByText("Del Mar to Downtown Long Beach")).toHaveLength(3);

    fireEvent.change(screen.getByLabelText(/earliest time/i), { target: { value: "10:00" } });

    await waitFor(() => {
      expect(screen.getByText("Search criteria changed")).toBeInTheDocument();
    });
    expect(screen.queryByText("Del Mar to Downtown Long Beach")).not.toBeInTheDocument();
  });
});
