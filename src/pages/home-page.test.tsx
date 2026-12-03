import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import routeFixture from "../../public/data/routes/a-line/route.fixture.json";
import stationFixture from "../../public/data/catalog/stations.fixture.json";
import { HomePage } from "./home-page";

const manifestFixture = {
  schemaVersion: 1,
  datasetId: "fixture-a-line-2026-08-03",
  generatedAt: "2026-08-03T17:45:00.000Z",
  source: {
    id: "fixture",
    label: "Phase 1 fixture data",
    url: "https://gitlab.com/LACMTA/gtfs_rail/raw/master/gtfs_rail.zip",
    retrievedAt: "2026-08-03T17:45:00.000Z",
  },
  serviceDateRange: {
    start: "2026-08-03",
    end: "2026-08-09",
  },
  routeCatalogPath: "data/catalog/routes.fixture.json",
  stationCatalogPath: "data/catalog/stations.fixture.json",
  routes: [
    {
      id: "801",
      slug: "a-line",
      shortName: "A",
      longName: "A Line",
      routeType: 0,
      color: "0072BC",
      dataPath: "data/routes/a-line/route.fixture.json",
    },
  ],
};

function renderWithRouter(initialEntries = ["/"]) {
  const router = createMemoryRouter([{ path: "/", element: <HomePage /> }], { initialEntries });

  render(<RouterProvider router={router} />);

  return router;
}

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
    renderWithRouter();

    await screen.findByText("Schedule fixture loaded");

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: manifestFixture.serviceDateRange.start } });
    fireEvent.click(screen.getByRole("button", { name: /search/i }));

    await screen.findByText("3 trips found");
    expect(await screen.findAllByText("Rail")).toHaveLength(6);
    expect(await screen.findAllByText("Direct trip")).toHaveLength(3);
    expect(await screen.findAllByText("Line details")).toHaveLength(3);
    expect(await screen.findAllByText(/Start:/)).toHaveLength(3);
    expect(await screen.findAllByText(/End:/)).toHaveLength(3);
    expect(await screen.findAllByText("Stops on this trip")).toHaveLength(3);
    expect(screen.getAllByText("Mon, Aug 3, 2026")).toHaveLength(3);
    expect(screen.getAllByText("Stops on this trip")[0].closest("details")).not.toHaveAttribute("open");

    fireEvent.change(screen.getByLabelText(/earliest time/i), { target: { value: "10:00" } });

    await waitFor(() => {
      expect(screen.getByText("Search criteria changed")).toBeInTheDocument();
    });
    expect(screen.queryByText("Stops on this trip")).not.toBeInTheDocument();
  });

  it("updates the URL after a submitted search", async () => {
    const router = renderWithRouter();

    await screen.findByText("Schedule fixture loaded");

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: manifestFixture.serviceDateRange.start } });
    fireEvent.click(screen.getByRole("button", { name: /search/i }));

    await screen.findByText("3 trips found");
    expect(router.state.location.search).toBe(
      "?from=del-mar&to=downtown-long-beach&date=2026-08-03&after=09%3A00",
    );
  });

  it("loads and runs a shared search URL", async () => {
    renderWithRouter(["/?from=downtown-long-beach&to=del-mar&date=2026-08-03&after=09%3A00"]);

    await screen.findByText("1 trip found");
    expect(screen.getByText(/Start:/).parentElement).toHaveTextContent("Downtown Long Beach");
    expect(screen.getByText(/End:/).parentElement).toHaveTextContent("Del Mar");
  });
});
