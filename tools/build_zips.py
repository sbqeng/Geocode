"""Builds site/zips.json from GeoNames' US postal codes (CC BY 4.0).

Download https://download.geonames.org/export/zip/US.zip, then run: python tools/build_zips.py US.zip
"""
import json
import sys
import zipfile
from pathlib import Path

# The US has over 40,000; far fewer means a broken download, which must not reach the website.
FEWEST_CODES = 30_000
TARGET = Path(__file__).resolve().parent.parent / "site" / "zips.json"


def read_zips(lines):
    """Turns GeoNames' tab-separated lines into {ZIP code: [place, state, latitude, longitude]}."""
    zips = {}
    for line in lines:
        fields = line.rstrip("\n").split("\t")
        code, place, state, latitude, longitude = fields[1], fields[2], fields[3], fields[9], fields[10]
        zips[code] = [place, state or None, round(float(latitude), 4), round(float(longitude), 4)]
    return zips


def main(archive):
    """Reads the downloaded archive and writes the file that the website uses."""
    with zipfile.ZipFile(archive) as downloaded:
        zips = read_zips(downloaded.read("US.txt").decode("utf-8").splitlines())
    if len(zips) < FEWEST_CODES:
        sys.exit(f"Only {len(zips)} ZIP codes in {archive}: the list was not changed.")
    TARGET.write_text(json.dumps(zips, ensure_ascii=False, separators=(",", ":"), sort_keys=True), encoding="utf-8")
    print(f"{len(zips)} ZIP codes written to {TARGET}")


if __name__ == "__main__":
    main(sys.argv[1])
