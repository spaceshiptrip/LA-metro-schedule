"""Placeholder GTFS pipeline entry point for Phase 4."""

from __future__ import annotations

import argparse


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile Metro rail GTFS into static JSON.")
    parser.add_argument("--output", default="public/data", help="Output directory for static data.")
    parser.parse_args()
    raise SystemExit("GTFS pipeline is planned for Phase 4.")


if __name__ == "__main__":
    main()
