"""Download and safely extract GTFS ZIP archives."""

from __future__ import annotations

from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

from scripts.shared.atomic_write import write_text_atomic


class GtfsDownloadError(Exception):
    """Raised when GTFS download or ZIP extraction fails."""


def download_file(url: str, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with urlopen(url, timeout=30) as response:
        data = response.read()

    output_path.write_bytes(data)


def safe_extract_zip(zip_path: Path, output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    output_root = output_dir.resolve()

    with ZipFile(zip_path) as archive:
        for member in archive.infolist():
            member_path = output_dir / member.filename
            resolved_member_path = member_path.resolve()

            if output_root != resolved_member_path and output_root not in resolved_member_path.parents:
                raise GtfsDownloadError(f"Unsafe ZIP member path: {member.filename}")

            if member.is_dir():
                resolved_member_path.mkdir(parents=True, exist_ok=True)
                continue

            resolved_member_path.parent.mkdir(parents=True, exist_ok=True)
            resolved_member_path.write_bytes(archive.read(member))


def write_source_url(output_dir: Path, source_url: str) -> None:
    write_text_atomic(output_dir / "SOURCE_URL.txt", source_url + "\n")
