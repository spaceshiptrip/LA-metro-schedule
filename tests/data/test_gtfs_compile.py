from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from scripts.gtfs.compile import compile_route, write_compiled_dataset
from scripts.gtfs.download import GtfsDownloadError, safe_extract_zip
from scripts.gtfs.parse import GtfsParseError, parse_feed


FIXTURE_DIR = Path(__file__).resolve().parents[2] / "fixtures" / "gtfs" / "minimal-valid"


class GtfsCompileTest(unittest.TestCase):
    def test_parse_minimal_feed(self) -> None:
        feed = parse_feed(FIXTURE_DIR)

        self.assertEqual(len(feed.routes), 1)
        self.assertEqual(len(feed.stops), 3)
        self.assertEqual(len(feed.trips), 5)
        self.assertEqual(len(feed.stop_times), 14)

    def test_compile_route_contract(self) -> None:
        feed = parse_feed(FIXTURE_DIR)
        compiled = compile_route(
            feed=feed,
            route_id="801",
            generated_at="2026-08-03T17:45:00.000Z",
            source_url="https://example.com/gtfs_rail.zip",
            source_sha256="0" * 64,
        )

        manifest = compiled["manifest"]
        route_data = compiled["route_data"]
        station_catalog = compiled["station_catalog"]

        self.assertEqual(manifest["datasetId"], "gtfs-a-line-2026-08-03-2026-08-08")
        self.assertEqual(manifest["source"]["sha256"], "0" * 64)
        self.assertEqual(manifest["routes"][0]["dataPath"], "data/routes/a-line/route.generated.json")
        self.assertEqual(route_data["slug"], "a-line")
        self.assertEqual(route_data["serviceDateRange"], {"start": "2026-08-03", "end": "2026-08-08"})
        self.assertEqual(len(route_data["trips"]), 5)
        self.assertIn("2026-08-03", route_data["trips"][0]["serviceDates"])
        self.assertEqual(len(station_catalog["stations"]), 3)

    def test_write_compiled_dataset(self) -> None:
        feed = parse_feed(FIXTURE_DIR)
        compiled = compile_route(
            feed=feed,
            route_id="801",
            generated_at="2026-08-03T17:45:00.000Z",
            source_url="https://example.com/gtfs_rail.zip",
        )

        with tempfile.TemporaryDirectory() as temp_dir:
            output_dir = Path(temp_dir)
            write_compiled_dataset(compiled, output_dir)

            manifest = json.loads((output_dir / "manifest.json").read_text(encoding="utf-8"))
            route = json.loads((output_dir / "data/routes/a-line/route.generated.json").read_text(encoding="utf-8"))

        self.assertEqual(manifest["routeCatalogPath"], "data/catalog/routes.generated.json")
        self.assertEqual(route["trips"][0]["tripId"], "fixture-a-line-northbound-0900")

    def test_missing_required_file_fails(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            with self.assertRaisesRegex(GtfsParseError, "Missing required GTFS file"):
                parse_feed(Path(temp_dir))

    def test_safe_extract_rejects_zip_slip_path(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            zip_path = temp_path / "unsafe.zip"

            with ZipFile(zip_path, "w") as archive:
                archive.writestr("../evil.txt", "nope")

            with self.assertRaisesRegex(GtfsDownloadError, "Unsafe ZIP member path"):
                safe_extract_zip(zip_path, temp_path / "out")

    def test_safe_extract_local_zip(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            zip_path = temp_path / "feed.zip"

            with ZipFile(zip_path, "w") as archive:
                for source_file in FIXTURE_DIR.glob("*.txt"):
                    archive.write(source_file, source_file.name)

            output_dir = temp_path / "out"
            safe_extract_zip(zip_path, output_dir)

            self.assertTrue((output_dir / "routes.txt").exists())
            self.assertEqual(parse_feed(output_dir).routes[0].route_id, "801")


if __name__ == "__main__":
    unittest.main()
