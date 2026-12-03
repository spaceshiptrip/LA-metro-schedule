"""Typed GTFS rows used by the static compiler."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Route:
    route_id: str
    route_short_name: str
    route_long_name: str
    route_type: int | None
    route_color: str | None


@dataclass(frozen=True)
class Stop:
    stop_id: str
    stop_name: str
    stop_lat: float | None
    stop_lon: float | None
    location_type: str
    parent_station: str | None


@dataclass(frozen=True)
class Trip:
    route_id: str
    service_id: str
    trip_id: str
    trip_headsign: str
    direction_id: int | None


@dataclass(frozen=True)
class StopTime:
    trip_id: str
    arrival_time: str
    departure_time: str
    stop_id: str
    stop_sequence: int
    pickup_type: int | None
    drop_off_type: int | None


@dataclass(frozen=True)
class Calendar:
    service_id: str
    monday: bool
    tuesday: bool
    wednesday: bool
    thursday: bool
    friday: bool
    saturday: bool
    sunday: bool
    start_date: str
    end_date: str


@dataclass(frozen=True)
class CalendarDate:
    service_id: str
    date: str
    exception_type: int


@dataclass(frozen=True)
class GtfsFeed:
    routes: list[Route]
    stops: list[Stop]
    trips: list[Trip]
    stop_times: list[StopTime]
    calendars: list[Calendar]
    calendar_dates: list[CalendarDate]
