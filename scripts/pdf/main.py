"""Placeholder PDF backup pipeline entry point for Phase 9."""

from __future__ import annotations

import argparse


def main() -> int:
    parser = argparse.ArgumentParser(description="Parse Metro timetable PDF backup data.")
    parser.add_argument("--pdf", help="Path to the timetable PDF.")
    parser.add_argument("--out", default="build/pdf-backup", help="Output directory.")
    parser.parse_args()
    raise SystemExit("PDF backup pipeline is planned for Phase 9.")


if __name__ == "__main__":
    main()
