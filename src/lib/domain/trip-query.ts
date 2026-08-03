import { serviceCategoryForDate } from "./service-calendar";
import type { CompiledRouteData, ServiceDate, StopTime, Trip } from "./types";

export interface JourneyQuery {
  originStationKey: string;
  destinationStationKey: string;
  serviceDate: ServiceDate;
  earliestDeparture: number;
  maxResults?: number;
}

export interface JourneyResult {
  routeSlug: string;
  tripId: string;
  serviceDate: ServiceDate;
  originStationKey: string;
  destinationStationKey: string;
  scheduledDeparture: number;
  scheduledArrival: number;
  durationSeconds: number;
  directionLabel: string;
  toward: string;
  realtimeStatus: "not-configured";
  source: "gtfs-static";
  stops: StopTime[];
}

export type JourneyQueryEmptyReason =
  | "outside-coverage"
  | "no-service-on-date"
  | "same-station"
  | "station-not-on-route"
  | "no-direct-trip"
  | "no-trip-after-time";

export type JourneyQueryOutcome =
  | {
      status: "ok";
      results: JourneyResult[];
    }
  | {
      status: "empty";
      reason: JourneyQueryEmptyReason;
      results: [];
    };

interface MatchedTrip {
  trip: Trip;
  origin: StopTime;
  destination: StopTime;
  stops: StopTime[];
}

function isWithinCoverage(route: CompiledRouteData, serviceDate: ServiceDate) {
  return serviceDate >= route.serviceDateRange.start && serviceDate <= route.serviceDateRange.end;
}

function hasServiceOnDate(route: CompiledRouteData, serviceDate: ServiceDate) {
  const serviceCategory = serviceCategoryForDate(serviceDate);

  return route.serviceWindows.some(
    (serviceWindow) => serviceWindow.category === serviceCategory && serviceWindow.dates.includes(serviceDate),
  );
}

function stationKeysForRoute(route: CompiledRouteData) {
  return new Set(route.trips.flatMap((trip) => trip.stopTimes.map((stopTime) => stopTime.stationKey)));
}

function allowsPickup(stopTime: StopTime) {
  return stopTime.pickupType === undefined || stopTime.pickupType !== 1;
}

function allowsDropOff(stopTime: StopTime) {
  return stopTime.dropOffType === undefined || stopTime.dropOffType !== 1;
}

function findStationPair(trip: Trip, originStationKey: string, destinationStationKey: string): MatchedTrip | null {
  const originIndex = trip.stopTimes.findIndex(
    (stopTime) => stopTime.stationKey === originStationKey && allowsPickup(stopTime),
  );

  if (originIndex < 0) {
    return null;
  }

  const destinationOffset = trip.stopTimes
    .slice(originIndex + 1)
    .findIndex((stopTime) => stopTime.stationKey === destinationStationKey && allowsDropOff(stopTime));

  if (destinationOffset < 0) {
    return null;
  }

  const destinationIndex = originIndex + 1 + destinationOffset;
  const destination = trip.stopTimes[destinationIndex];

  return {
    trip,
    origin: trip.stopTimes[originIndex],
    destination,
    stops: trip.stopTimes.slice(originIndex, destinationIndex + 1),
  };
}

export function findDirectTrips(route: CompiledRouteData, query: JourneyQuery): JourneyResult[] {
  const maxResults = query.maxResults ?? 5;

  return route.trips
    .filter((trip) => trip.serviceDates.includes(query.serviceDate))
    .map((trip) => findStationPair(trip, query.originStationKey, query.destinationStationKey))
    .filter((match): match is MatchedTrip => match !== null)
    .filter((match) => match.origin.departure >= query.earliestDeparture)
    .sort((left, right) => left.origin.departure - right.origin.departure)
    .slice(0, maxResults)
    .map((match) => ({
      routeSlug: route.slug,
      tripId: match.trip.tripId,
      serviceDate: query.serviceDate,
      originStationKey: query.originStationKey,
      destinationStationKey: query.destinationStationKey,
      scheduledDeparture: match.origin.departure,
      scheduledArrival: match.destination.arrival,
      durationSeconds: match.destination.arrival - match.origin.departure,
      directionLabel: match.trip.directionLabel,
      toward: match.trip.headsign || match.trip.directionLabel,
      realtimeStatus: "not-configured",
      source: "gtfs-static",
      stops: match.stops,
    }));
}

export function queryDirectTrips(route: CompiledRouteData, query: JourneyQuery): JourneyQueryOutcome {
  if (query.originStationKey === query.destinationStationKey) {
    return { status: "empty", reason: "same-station", results: [] };
  }

  if (!isWithinCoverage(route, query.serviceDate)) {
    return { status: "empty", reason: "outside-coverage", results: [] };
  }

  const routeStationKeys = stationKeysForRoute(route);

  if (!routeStationKeys.has(query.originStationKey) || !routeStationKeys.has(query.destinationStationKey)) {
    return { status: "empty", reason: "station-not-on-route", results: [] };
  }

  if (!hasServiceOnDate(route, query.serviceDate)) {
    return { status: "empty", reason: "no-service-on-date", results: [] };
  }

  const directTripsForDate = route.trips
    .filter((trip) => trip.serviceDates.includes(query.serviceDate))
    .map((trip) => findStationPair(trip, query.originStationKey, query.destinationStationKey))
    .filter((match): match is MatchedTrip => match !== null);

  if (directTripsForDate.length === 0) {
    return { status: "empty", reason: "no-direct-trip", results: [] };
  }

  const results = findDirectTrips(route, query);

  if (results.length === 0) {
    return { status: "empty", reason: "no-trip-after-time", results: [] };
  }

  return { status: "ok", results };
}
