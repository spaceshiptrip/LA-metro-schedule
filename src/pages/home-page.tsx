import { ArrowRightLeft, CalendarDays, Clock, Route, Search } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import { loadCompiledRoute, loadManifest, loadStationCatalog } from "../lib/api/static-data-client";
import { formatDuration, formatServiceTime, parseClockTime } from "../lib/domain/service-time";
import {
  queryDirectTrips,
  type JourneyQueryEmptyReason,
  type JourneyQueryOutcome,
  type JourneyResult,
} from "../lib/domain/trip-query";
import type { CompiledRouteData, Manifest, ServiceDate, Station } from "../lib/domain/types";

interface HomeData {
  manifest: Manifest;
  route: CompiledRouteData;
  stations: Station[];
}

function todayInLosAngeles(): ServiceDate {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return formatter.format(new Date()) as ServiceDate;
}

const emptyReasonLabels: Record<JourneyQueryEmptyReason, string> = {
  "outside-coverage": "The selected date is outside the fixture data coverage.",
  "no-service-on-date": "No fixture service is active on the selected date.",
  "same-station": "Choose two different stations.",
  "station-not-on-route": "One of the selected stations is not available on this route.",
  "no-direct-trip": "No direct fixture trip serves that station pair.",
  "no-trip-after-time": "Direct fixture trips exist, but none depart after the selected time.",
};

function isServiceDate(value: string | null): value is ServiceDate {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

function isClockTime(value: string | null): value is string {
  return Boolean(value && /^\d{2}:\d{2}$/.test(value));
}

function readInitialSearch(searchParams: URLSearchParams) {
  const dateParam = searchParams.get("date");
  const afterParam = searchParams.get("after");

  return {
    originStationKey: searchParams.get("from") ?? "del-mar",
    destinationStationKey: searchParams.get("to") ?? "downtown-long-beach",
    serviceDate: isServiceDate(dateParam) ? dateParam : todayInLosAngeles(),
    earliestTime: isClockTime(afterParam) ? afterParam : "09:00",
    shouldAutoSearch: Boolean(searchParams.get("from") || searchParams.get("to") || searchParams.get("date") || searchParams.get("after")),
  };
}

function formatServiceDate(serviceDate: ServiceDate) {
  const [year, month, day] = serviceDate.split("-").map(Number);

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function readableRouteLabel(routeShortName: string, routeLongName: string) {
  return routeLongName.includes(routeShortName) ? routeLongName : `${routeShortName} ${routeLongName}`;
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialSearch] = useState(() => readInitialSearch(searchParams));
  const [data, setData] = useState<HomeData | null>(null);
  const [originStationKey, setOriginStationKey] = useState(initialSearch.originStationKey);
  const [destinationStationKey, setDestinationStationKey] = useState(initialSearch.destinationStationKey);
  const [serviceDate, setServiceDate] = useState<ServiceDate>(initialSearch.serviceDate);
  const [earliestTime, setEarliestTime] = useState(initialSearch.earliestTime);
  const [results, setResults] = useState<JourneyResult[]>([]);
  const [status, setStatus] = useState("Loading schedule data");
  const [hasSearched, setHasSearched] = useState(false);
  const [hasLoadedSharedSearch, setHasLoadedSharedSearch] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        const manifest = await loadManifest();
        const [stationCatalog, route] = await Promise.all([
          loadStationCatalog(manifest),
          loadCompiledRoute(manifest.routes[0].dataPath),
        ]);

        if (!ignore) {
          setData({ manifest, route, stations: stationCatalog.stations });
          setStatus("Schedule fixture loaded");
        }
      } catch (error) {
        if (!ignore) {
          setStatus(error instanceof Error ? error.message : "Unable to load schedule data");
        }
      }
    }

    void loadData();

    return () => {
      ignore = true;
    };
  }, []);

  const stationOptions = useMemo(() => data?.stations ?? [], [data]);
  const stationNameByKey = useMemo(
    () => new Map(stationOptions.map((station) => [station.key, station.name])),
    [stationOptions],
  );
  const stationName = useCallback(
    (stationKey: string) => stationNameByKey.get(stationKey) ?? stationKey,
    [stationNameByKey],
  );
  const canSearch = Boolean(data) && originStationKey !== destinationStationKey;

  function applyOutcome(outcome: JourneyQueryOutcome) {
    setResults(outcome.results);
    setHasSearched(true);
    setStatus(
      outcome.status === "ok"
        ? `${outcome.results.length} trip${outcome.results.length === 1 ? "" : "s"} found`
        : emptyReasonLabels[outcome.reason],
    );
  }

  const runSearch = useCallback((route: CompiledRouteData) => {
    return queryDirectTrips(route, {
      originStationKey,
      destinationStationKey,
      serviceDate,
      earliestDeparture: parseClockTime(earliestTime),
      maxResults: 5,
    });
  }, [destinationStationKey, earliestTime, originStationKey, serviceDate]);

  useEffect(() => {
    if (!data || hasLoadedSharedSearch || !initialSearch.shouldAutoSearch) {
      return;
    }

    applyOutcome(runSearch(data.route));
    setHasLoadedSharedSearch(true);
  }, [data, hasLoadedSharedSearch, initialSearch.shouldAutoSearch, runSearch]);

  function clearPreviousSearch() {
    if (hasSearched) {
      setResults([]);
      setStatus("Search criteria changed");
      setHasSearched(false);
    }
  }

  function handleSwap() {
    setOriginStationKey(destinationStationKey);
    setDestinationStationKey(originStationKey);
    clearPreviousSearch();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!data || !canSearch) {
      setResults([]);
      setStatus(originStationKey === destinationStationKey ? "Choose two different stations" : "Schedule data is still loading");
      return;
    }

    const outcome = runSearch(data.route);

    setSearchParams({
      from: originStationKey,
      to: destinationStationKey,
      date: serviceDate,
      after: earliestTime,
    });

    applyOutcome(outcome);
  }

  return (
    <section className="grid gap-8">
      <div className="grid gap-3">
        <p className="text-sm font-medium uppercase text-muted-foreground">A Line schedule lookup</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-normal text-balance">
          Find direct LA Metro rail trips from static schedule data.
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          This first interactive slice uses fixture data while the GTFS compiler is being built.
        </p>
      </div>

      <form className="grid gap-4 rounded border border-border bg-surface p-4 shadow-sm" aria-label="Journey search" onSubmit={handleSubmit}>
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
          <label className="grid gap-2 text-sm font-medium">
            From
            <select
              className="input"
              value={originStationKey}
              onChange={(event) => {
                setOriginStationKey(event.target.value);
                clearPreviousSearch();
              }}
            >
              {stationOptions.map((station) => (
                <option key={station.key} value={station.key}>
                  {station.name}
                </option>
              ))}
            </select>
          </label>
          <Button type="button" variant="secondary" aria-label="Swap origin and destination" onClick={handleSwap} disabled={!data}>
            <ArrowRightLeft aria-hidden="true" size={18} />
          </Button>
          <label className="grid gap-2 text-sm font-medium">
            To
            <select
              className="input"
              value={destinationStationKey}
              onChange={(event) => {
                setDestinationStationKey(event.target.value);
                clearPreviousSearch();
              }}
            >
              {stationOptions.map((station) => (
                <option key={station.key} value={station.key}>
                  {station.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="grid gap-2 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden="true" size={16} />
              Date
            </span>
            <input
              className="input"
              type="date"
              value={serviceDate}
              onChange={(event) => {
                setServiceDate(event.target.value as ServiceDate);
                clearPreviousSearch();
              }}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <Clock aria-hidden="true" size={16} />
              Earliest time
            </span>
            <input
              className="input"
              type="time"
              value={earliestTime}
              onChange={(event) => {
                setEarliestTime(event.target.value);
                clearPreviousSearch();
              }}
            />
          </label>
          <Button type="submit" disabled={!canSearch}>
            <Search aria-hidden="true" size={18} />
            Search
          </Button>
        </div>
      </form>

      <section className="grid gap-3" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Results</h2>
          <span className="text-sm text-muted-foreground">{status}</span>
        </div>
        {results.length > 0 ? (
          <div className="grid gap-3">
            {results.map((result) => (
              <article className="grid gap-2 rounded border border-border bg-surface p-4 shadow-sm" key={result.tripId}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="grid min-w-10 place-items-center rounded px-2 py-1 text-sm font-semibold text-white"
                      style={{ backgroundColor: `#${result.routeColor ?? "4b5563"}` }}
                    >
                      {result.routeShortName}
                    </span>
                    <span className="text-sm font-medium">{readableRouteLabel(result.routeShortName, result.routeLongName)}</span>
                    <span className="rounded bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">{result.routeMode}</span>
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">{formatServiceDate(result.serviceDate)}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-2xl font-semibold">{formatServiceTime(result.scheduledDeparture)}</span>
                  <span className="text-muted-foreground">to {formatServiceTime(result.scheduledArrival)}</span>
                </div>
                <div className="grid gap-1 text-sm font-medium sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">Start: </span>
                    {stationName(result.originStationKey)}
                    <span className="text-muted-foreground"> at {formatServiceTime(result.scheduledDeparture)}</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">End: </span>
                    {stationName(result.destinationStationKey)}
                    <span className="text-muted-foreground"> at {formatServiceTime(result.scheduledArrival)}</span>
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatDuration(result.durationSeconds)} · {result.directionLabel} toward {result.toward}
                </p>
                <div className="flex flex-wrap gap-2 text-xs font-medium">
                  <span className="rounded bg-secondary px-2 py-1 text-secondary-foreground">Scheduled</span>
                  <span className="rounded bg-secondary px-2 py-1 text-secondary-foreground">GTFS static</span>
                  <span className="rounded bg-secondary px-2 py-1 text-secondary-foreground">
                    {result.transferCount === 0 ? "Direct trip" : `${result.transferCount} transfer${result.transferCount === 1 ? "" : "s"}`}
                  </span>
                  <span className="rounded bg-secondary px-2 py-1 text-secondary-foreground">Trip {result.tripId}</span>
                </div>
                <div className="mt-2 grid gap-2 rounded border border-border bg-background p-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Route aria-hidden="true" size={16} />
                    Line details
                  </div>
                  <ol className="grid gap-2">
                    {result.segments.map((segment, index) => (
                      <li
                        className="grid gap-1 text-sm sm:grid-cols-[auto_1fr_auto] sm:items-center"
                        key={`${result.tripId}-${segment.routeSlug}-${index}`}
                      >
                        <span
                          className="grid min-w-10 place-items-center rounded px-2 py-1 text-xs font-semibold text-white"
                          style={{ backgroundColor: `#${segment.routeColor ?? "4b5563"}` }}
                        >
                          {segment.routeShortName}
                        </span>
                        <span>
                          <span className="font-medium">{segment.routeMode}</span>
                          <span className="text-muted-foreground">
                            {" "}
                            {readableRouteLabel(segment.routeShortName, segment.routeLongName)} from {stationName(segment.originStationKey)} to{" "}
                            {stationName(segment.destinationStationKey)}
                          </span>
                        </span>
                        <span className="text-muted-foreground">
                          {formatServiceTime(segment.scheduledDeparture)} to {formatServiceTime(segment.scheduledArrival)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
                <details className="mt-2 rounded border border-border bg-background p-3">
                  <summary className="cursor-pointer text-sm font-medium">Stops on this trip</summary>
                  <ol className="mt-3 grid gap-2">
                    {result.stops.map((stop, index) => {
                      const isFirstStop = index === 0;
                      const isLastStop = index === result.stops.length - 1;

                      return (
                        <li className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-sm" key={`${result.tripId}-${stop.stopSequence}`}>
                          <span className="grid size-6 place-items-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground">
                            {index + 1}
                          </span>
                          <span>
                            {stationName(stop.stationKey)}
                            {isFirstStop ? <span className="text-muted-foreground"> · start</span> : null}
                            {isLastStop ? <span className="text-muted-foreground"> · end</span> : null}
                          </span>
                          <span className="text-muted-foreground">
                            {formatServiceTime(isFirstStop ? stop.departure : stop.arrival)}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </details>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded border border-border bg-surface p-4 text-sm text-muted-foreground">
            Choose stations and search. The fixture includes weekday trips between Del Mar, 7th Street/Metro Center, and Downtown Long Beach.
          </p>
        )}
      </section>
    </section>
  );
}
