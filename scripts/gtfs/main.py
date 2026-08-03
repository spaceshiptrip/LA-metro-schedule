"""Compile Metro rail GTFS into static JSON for the browser app."""

from __future__ import annotations

import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from scripts.gtfs.compile import compile_route, generated_timestamp, write_compiled_dataset
from scripts.gtfs.download import download_file, safe_extract_zip
from scripts.gtfs.parse import parse_feed
from scripts.shared.hashing import sha256_file

DEFAULT_SOURCE_URL = "https://gitlab.com/LACMTA/gtfs_rail/raw/master/gtfs_rail.zip"


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile Metro rail GTFS into static JSON.")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--input-dir", help="Directory containing extracted GTFS text files.")
    source.add_argument("--zip", help="Path to a local GTFS ZIP archive.")
    source.add_argument("--url", help="URL to a GTFS ZIP archive.")
    parser.add_argument("--output", default="public/data", help="Output directory for static data.")
    parser.add_argument("--route-id", default="801", help="GTFS route_id to compile.")
    parser.add_argument("--source-url", default=DEFAULT_SOURCE_URL, help="Source URL recorded in provenance.")
    args = parser.parse_args()

    with TemporaryDirectory() as temp_dir_name:
        temp_dir = Path(temp_dir_name)

        if args.input_dir:
            feed_dir = Path(args.input_dir)
            source_url = args.source_url
            source_sha256 = None
        elif args.zip:
            zip_path = Path(args.zip)
            feed_dir = temp_dir / "feed"
            safe_extract_zip(zip_path, feed_dir)
            source_url = args.source_url
            source_sha256 = sha256_file(zip_path)
        else:
            zip_path = temp_dir / "gtfs.zip"
            download_file(args.url, zip_path)
            feed_dir = temp_dir / "feed"
            safe_extract_zip(zip_path, feed_dir)
            source_url = args.url
            source_sha256 = sha256_file(zip_path)

        feed = parse_feed(feed_dir)
        compiled = compile_route(
            feed=feed,
            route_id=args.route_id,
            generated_at=generated_timestamp(),
            source_url=source_url,
            source_sha256=source_sha256,
        )
        write_compiled_dataset(compiled, Path(args.output))

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
