"""GTFS CSV parsing."""

from __future__ import annotations

import csv
from pathlib import Path

from scripts.gtfs.models import Calendar, CalendarDate, GtfsFeed, Route, Stop, StopTime, Trip

REQUIRED_FILES = (
    "routes.txt",
    "stops.txt",
    "trips.txt",
    "stop_times.txt",
    "calendar.txt",
)


class GtfsParseError(Exception):
    """Raised when a GTFS feed cannot be parsed into the expected static model."""


def _read_rows(feed_dir: Path, filename: str) -> list[dict[str, str]]:
    path = feed_dir / filename

    if not path.exists():
        raise GtfsParseError(f"Missing required GTFS file: {filename}")

    with path.open("r", encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def _optional_rows(feed_dir: Path, filename: str) -> list[dict[str, str]]:
    path = feed_dir / filename

    if not path.exists():
        return []

    with path.open("r", encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def _bool(row: dict[str, str], key: str) -> bool:
    return row.get(key, "0") == "1"


def _optional_float(value: str | None) -> float | None:
    return float(value) if value else None


def _optional_int(value: str | None) -> int | None:
    return int(value) if value not in (None, "") else None


def _require(row: dict[str, str], key: str, filename: str) -> str:
    value = row.get(key)

    if value is None or value == "":
        raise GtfsParseError(f"Missing {key} in {filename}")

    return value


def validate_required_files(feed_dir: Path) -> None:
    for filename in REQUIRED_FILES:
        if not (feed_dir / filename).exists():
            raise GtfsParseError(f"Missing required GTFS file: {filename}")


def parse_feed(feed_dir: Path) -> GtfsFeed:
    validate_required_files(feed_dir)

    routes = [
        Route(
            route_id=_require(row, "route_id", "routes.txt"),
            route_short_name=row.get("route_short_name", ""),
            route_long_name=row.get("route_long_name", ""),
            route_type=_optional_int(row.get("route_type")),
            route_color=row.get("route_color") or None,
        )
        for row in _read_rows(feed_dir, "routes.txt")
    ]

    stops = [
        Stop(
            stop_id=_require(row, "stop_id", "stops.txt"),
            stop_name=_require(row, "stop_name", "stops.txt"),
            stop_lat=_optional_float(row.get("stop_lat")),
            stop_lon=_optional_float(row.get("stop_lon")),
            location_type=row.get("location_type", "0") or "0",
            parent_station=row.get("parent_station") or None,
        )
        for row in _read_rows(feed_dir, "stops.txt")
    ]

    trips = [
        Trip(
            route_id=_require(row, "route_id", "trips.txt"),
            service_id=_require(row, "service_id", "trips.txt"),
            trip_id=_require(row, "trip_id", "trips.txt"),
            trip_headsign=row.get("trip_headsign", ""),
            direction_id=_optional_int(row.get("direction_id")),
        )
        for row in _read_rows(feed_dir, "trips.txt")
    ]

    stop_times = [
        StopTime(
            trip_id=_require(row, "trip_id", "stop_times.txt"),
            arrival_time=_require(row, "arrival_time", "stop_times.txt"),
            departure_time=_require(row, "departure_time", "stop_times.txt"),
            stop_id=_require(row, "stop_id", "stop_times.txt"),
            stop_sequence=int(_require(row, "stop_sequence", "stop_times.txt")),
            pickup_type=_optional_int(row.get("pickup_type")),
            drop_off_type=_optional_int(row.get("drop_off_type")),
        )
        for row in _read_rows(feed_dir, "stop_times.txt")
    ]

    calendars = [
        Calendar(
            service_id=_require(row, "service_id", "calendar.txt"),
            monday=_bool(row, "monday"),
            tuesday=_bool(row, "tuesday"),
            wednesday=_bool(row, "wednesday"),
            thursday=_bool(row, "thursday"),
            friday=_bool(row, "friday"),
            saturday=_bool(row, "saturday"),
            sunday=_bool(row, "sunday"),
            start_date=_require(row, "start_date", "calendar.txt"),
            end_date=_require(row, "end_date", "calendar.txt"),
        )
        for row in _read_rows(feed_dir, "calendar.txt")
    ]

    calendar_dates = [
        CalendarDate(
            service_id=_require(row, "service_id", "calendar_dates.txt"),
            date=_require(row, "date", "calendar_dates.txt"),
            exception_type=int(_require(row, "exception_type", "calendar_dates.txt")),
        )
        for row in _optional_rows(feed_dir, "calendar_dates.txt")
    ]

    return GtfsFeed(
        routes=routes,
        stops=stops,
        trips=trips,
        stop_times=stop_times,
        calendars=calendars,
        calendar_dates=calendar_dates,
    )
