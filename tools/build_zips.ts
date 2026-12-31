// Builds site/zips.json from GeoNames' US postal codes (CC BY 4.0).
// Download https://download.geonames.org/export/zip/US.zip, then run: unzip -p US.zip US.txt | node tools/build_zips.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// The US has over 40,000; far fewer means a broken download, which must not reach the website.
const FEWEST_CODES = 30_000;
const TARGET = new URL('../site/zips.json', import.meta.url);

type Zip = [place: string, state: string | null, latitude: number, longitude: number];

/** Turns GeoNames' tab-separated lines into {ZIP code: [place, state, latitude, longitude]}. */
export function readZips(text: string): Record<string, Zip> {
  const zips: Record<string, Zip> = {};
  for (const line of text.split(/\r?\n/).filter(Boolean)) {
    const fields = line.split('\t');
    const [code, place, state, latitude, longitude] = [1, 2, 3, 9, 10].map((column) => fields[column]);
    const position = [latitude, longitude].map((value) => (value?.trim() ? Number(Number(value).toFixed(4)) : NaN));
    if (!code || !position.every(Number.isFinite)) throw new Error(`Broken line in the GeoNames file: ${line}`);
    zips[code] = [place, state || null, position[0], position[1]];
  }
  return zips;
}

/** The file's text, with the codes in order so that a change is easy to read in a pull request. */
export function toJson(zips: Record<string, Zip>): string {
  return `{${Object.keys(zips).sort().map((code) => `${JSON.stringify(code)}:${JSON.stringify(zips[code])}`).join(',')}}`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const zips = readZips(readFileSync(0, 'utf8'));
  const count = Object.keys(zips).length;
  if (count < FEWEST_CODES) {
    console.error(`Only ${count} ZIP codes: the list was not changed.`);
    process.exit(1);
  }
  writeFileSync(TARGET, toJson(zips));
  console.log(`${count} ZIP codes written to site/zips.json`);
}
