"""Compile parsed GTFS into the browser static-data contract."""

from __future__ import annotations

import json
import re
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from scripts.gtfs.models import Calendar, CalendarDate, GtfsFeed, Route, Stop, StopTime, Trip
from scripts.shared.atomic_write import write_text_atomic

ServiceCategory = str


class GtfsCompileError(Exception):
    """Raised when parsed GTFS cannot be compiled into static browser data."""


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "unknown"


def route_display_short_name(route: Route) -> str:
    if route.route_short_name.strip():
        return route.route_short_name.strip()

    match = re.search(r"\b([A-Z])\s+Line\b", route.route_long_name)
    if match:
        return match.group(1)

    if route.route_long_name.strip():
        return route.route_long_name.strip()

    return route.route_id


def make_route_slug(route: Route) -> str:
    short_name = route_display_short_name(route)

    if re.fullmatch(r"[A-Za-z]", short_name):
        return slugify(f"{short_name}-line")

    return slugify(short_name)


def parse_service_date(value: str) -> date:
    return datetime.strptime(value, "%Y%m%d").date()


def service_date_to_string(value: date) -> str:
    return value.isoformat()


def service_category_for_date(value: date) -> ServiceCategory:
    if value.weekday() == 5:
        return "saturday"

    if value.weekday() == 6:
        return "sunday-holiday"

    return "weekday"


def parse_gtfs_time(value: str) -> int:
    match = re.fullmatch(r"(\d{1,2}):(\d{2}):(\d{2})", value)

    if not match:
        raise GtfsCompileError(f"Invalid GTFS time: {value}")

    hours, minutes, seconds = map(int, match.groups())

    if minutes > 59 or seconds > 59:
        raise GtfsCompileError(f"Invalid GTFS time: {value}")

    return hours * 60 * 60 + minutes * 60 + seconds


def direction_label(direction_id: int | None) -> str:
    if direction_id == 0:
        return "Northbound"

    if direction_id == 1:
        return "Southbound"

    return "Unknown direction"


def active_dates_for_calendar(calendar: Calendar, exceptions: list[CalendarDate]) -> list[date]:
    active_dates: set[date] = set()
    current_date = parse_service_date(calendar.start_date)
    end_date = parse_service_date(calendar.end_date)

    active_by_weekday = [
        calendar.monday,
        calendar.tuesday,
        calendar.wednesday,
        calendar.thursday,
        calendar.friday,
        calendar.saturday,
        calendar.sunday,
    ]

    while current_date <= end_date:
        if active_by_weekday[current_date.weekday()]:
            active_dates.add(current_date)
        current_date += timedelta(days=1)

    for exception in exceptions:
        exception_date = parse_service_date(exception.date)
        if exception.exception_type == 1:
            active_dates.add(exception_date)
        elif exception.exception_type == 2:
            active_dates.discard(exception_date)

    return sorted(active_dates)


def station_key_for_stop(stop: Stop, stops_by_id: dict[str, Stop]) -> str:
    if stop.parent_station and stop.parent_station in stops_by_id:
        return slugify(stops_by_id[stop.parent_station].stop_name)

    return slugify(stop.stop_name)


def station_record(stop: Stop, route_slug: str) -> dict[str, object]:
    record: dict[str, object] = {
        "id": slugify(stop.stop_name),
        "key": slugify(stop.stop_name),
        "name": stop.stop_name,
        "aliases": [],
        "routes": [route_slug],
    }

    if stop.stop_lat is not None:
        record["lat"] = stop.stop_lat
    if stop.stop_lon is not None:
        record["lon"] = stop.stop_lon

    return record


def route_summary(route: Route, route_slug: str) -> dict[str, object]:
    summary: dict[str, object] = {
        "id": route.route_id,
        "slug": route_slug,
        "shortName": route_display_short_name(route),
        "longName": route.route_long_name,
    }

    if route.route_type is not None:
        summary["routeType"] = route.route_type

    if route.route_color:
        summary["color"] = route.route_color

    return summary


def compile_route(
    feed: GtfsFeed,
    route_id: str,
    generated_at: str,
    source_url: str,
    source_sha256: str | None = None,
) -> dict[str, object]:
    route = next((candidate for candidate in feed.routes if candidate.route_id == route_id), None)

    if route is None:
        raise GtfsCompileError(f"Route {route_id} was not found in GTFS feed.")

    route_slug = make_route_slug(route)
    stops_by_id = {stop.stop_id: stop for stop in feed.stops}
    trips = [trip for trip in feed.trips if trip.route_id == route_id]
    trip_ids = {trip.trip_id for trip in trips}

    if not trips:
        raise GtfsCompileError(f"Route {route_id} has no trips.")

    stop_times_by_trip: dict[str, list[StopTime]] = defaultdict(list)
    for stop_time in feed.stop_times:
        if stop_time.trip_id in trip_ids:
            stop_times_by_trip[stop_time.trip_id].append(stop_time)

    exceptions_by_service_id: dict[str, list[CalendarDate]] = defaultdict(list)
    for exception in feed.calendar_dates:
        exceptions_by_service_id[exception.service_id].append(exception)

    calendars_by_service_id = {calendar.service_id: calendar for calendar in feed.calendars}
    active_dates_by_service_id: dict[str, list[date]] = {}
    all_active_dates: set[date] = set()

    for trip in trips:
        calendar = calendars_by_service_id.get(trip.service_id)
        if calendar is None:
            continue

        active_dates = active_dates_for_calendar(calendar, exceptions_by_service_id[trip.service_id])
        active_dates_by_service_id[trip.service_id] = active_dates
        all_active_dates.update(active_dates)

    if not all_active_dates:
        raise GtfsCompileError(f"Route {route_id} has no active service dates.")

    service_windows_by_category: dict[ServiceCategory, set[str]] = defaultdict(set)
    for active_dates in active_dates_by_service_id.values():
        for active_date in active_dates:
            service_windows_by_category[service_category_for_date(active_date)].add(service_date_to_string(active_date))

    compiled_trips: list[dict[str, object]] = []
    used_station_keys: set[str] = set()

    for trip in sorted(trips, key=lambda item: item.trip_id):
        active_dates = active_dates_by_service_id.get(trip.service_id, [])
        if not active_dates:
            continue

        ordered_stop_times = sorted(stop_times_by_trip[trip.trip_id], key=lambda item: item.stop_sequence)
        compiled_stop_times: list[dict[str, object]] = []

        for stop_time in ordered_stop_times:
            stop = stops_by_id.get(stop_time.stop_id)
            if stop is None:
                raise GtfsCompileError(f"Trip {trip.trip_id} references unknown stop {stop_time.stop_id}.")

            station_key = station_key_for_stop(stop, stops_by_id)
            used_station_keys.add(station_key)
            compiled_stop_time: dict[str, object] = {
                "stationKey": station_key,
                "arrival": parse_gtfs_time(stop_time.arrival_time),
                "departure": parse_gtfs_time(stop_time.departure_time),
                "stopSequence": stop_time.stop_sequence,
            }

            if stop_time.pickup_type is not None:
                compiled_stop_time["pickupType"] = stop_time.pickup_type
            if stop_time.drop_off_type is not None:
                compiled_stop_time["dropOffType"] = stop_time.drop_off_type

            compiled_stop_times.append(compiled_stop_time)

        if len(compiled_stop_times) < 2:
            continue

        first_active_date = active_dates[0]
        compiled_trips.append(
            {
                "tripId": trip.trip_id,
                "serviceCategory": service_category_for_date(first_active_date),
                "serviceDates": [service_date_to_string(active_date) for active_date in active_dates],
                "directionId": trip.direction_id,
                "directionLabel": direction_label(trip.direction_id),
                "headsign": trip.trip_headsign.strip() or direction_label(trip.direction_id),
                "stopTimes": compiled_stop_times,
            }
        )

    route_data_path = f"data/routes/{route_slug}/route.generated.json"
    route_catalog_path = "data/catalog/routes.generated.json"
    station_catalog_path = "data/catalog/stations.generated.json"
    route_summary_data = route_summary(route, route_slug)

    stations_by_key = {}
    for stop in feed.stops:
        key = station_key_for_stop(stop, stops_by_id)
        if key in used_station_keys and key not in stations_by_key:
            stations_by_key[key] = station_record(stop, route_slug)

    coverage_start = min(all_active_dates)
    coverage_end = max(all_active_dates)

    source: dict[str, object] = {
        "id": "metro-rail-gtfs",
        "label": "LA Metro static rail GTFS",
        "url": source_url,
        "retrievedAt": generated_at,
    }

    if source_sha256:
        source["sha256"] = source_sha256

    return {
        "manifest": {
            "schemaVersion": 1,
            "datasetId": f"gtfs-{route_slug}-{service_date_to_string(coverage_start)}-{service_date_to_string(coverage_end)}",
            "generatedAt": generated_at,
            "source": source,
            "serviceDateRange": {
                "start": service_date_to_string(coverage_start),
                "end": service_date_to_string(coverage_end),
            },
            "routeCatalogPath": route_catalog_path,
            "stationCatalogPath": station_catalog_path,
            "routes": [{**route_summary_data, "dataPath": route_data_path}],
        },
        "route_catalog_path": route_catalog_path,
        "route_catalog": {"schemaVersion": 1, "routes": [route_summary_data]},
        "station_catalog_path": station_catalog_path,
        "station_catalog": {"schemaVersion": 1, "stations": list(stations_by_key.values())},
        "route_data_path": route_data_path,
        "route_data": {
            "schemaVersion": 1,
            **route_summary_data,
            "serviceDateRange": {
                "start": service_date_to_string(coverage_start),
                "end": service_date_to_string(coverage_end),
            },
            "serviceWindows": [
                {"category": category, "dates": sorted(dates)}
                for category, dates in sorted(service_windows_by_category.items())
            ],
            "trips": compiled_trips,
        },
    }


def write_compiled_dataset(compiled: dict[str, object], output_dir: Path) -> None:
    def output_relative_path(path: object) -> str:
        if not isinstance(path, str):
            raise GtfsCompileError(f"Expected generated path to be a string: {path}")

        return path.removeprefix("data/")

    payloads = {
        "manifest.json": compiled["manifest"],
        output_relative_path(compiled["route_catalog_path"]): compiled["route_catalog"],
        output_relative_path(compiled["station_catalog_path"]): compiled["station_catalog"],
        output_relative_path(compiled["route_data_path"]): compiled["route_data"],
    }

    for relative_path, payload in payloads.items():
        write_text_atomic(output_dir / relative_path, json.dumps(payload, indent=2, sort_keys=False) + "\n")


def generated_timestamp() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
