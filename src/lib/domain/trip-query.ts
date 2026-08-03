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
}

interface MatchedTrip {
  trip: Trip;
  origin: StopTime;
  destination: StopTime;
}

function findStationPair(trip: Trip, originStationKey: string, destinationStationKey: string): MatchedTrip | null {
  const originIndex = trip.stopTimes.findIndex((stopTime) => stopTime.stationKey === originStationKey);

  if (originIndex < 0) {
    return null;
  }

  const destination = trip.stopTimes
    .slice(originIndex + 1)
    .find((stopTime) => stopTime.stationKey === destinationStationKey);

  if (!destination) {
    return null;
  }

  return {
    trip,
    origin: trip.stopTimes[originIndex],
    destination,
  };
}

export function findDirectTrips(route: CompiledRouteData, query: JourneyQuery): JourneyResult[] {
  const serviceCategory = serviceCategoryForDate(query.serviceDate);
  const maxResults = query.maxResults ?? 5;

  return route.trips
    .filter((trip) => trip.serviceCategory === serviceCategory)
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
      toward: match.trip.headsign,
      realtimeStatus: "not-configured",
      source: "gtfs-static",
    }));
}
