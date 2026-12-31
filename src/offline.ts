// Search with no internet. When the switch is on, the page and a list of cities are kept in the browser,
// and answer() gives the same shapes as the API, worked out on this device.
import { bearing, km, land, problem } from './geo.js';
import type { Batch, Distance, Lookup, Place, Problem, Reverse } from './types.js';

type City = { keys: string[]; place: Place };
type CityRow = [name: string, country: string, state: string | null, lat: number, lon: number, zone: number, others?: string];
type ZipList = Record<string, [name: string, state: string | null, lat: number, lon: number]>;

const CACHE = 'offline-v1'; // the same name as in sw.ts
const FILES = ['./', 'style.css', 'app.js', 'geo.js', 'globe.js', 'offline.js', 'cities.json', 'zips.json', 'fonts/plus-jakarta-sans-latin-wght-normal.woff2', 'fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2'];
const NEAR_KM = 50;
const CLOSE_KM = 10;
let cities: City[] | null = null;
let zips: ZipList | null = null;

/** False where browsers don't allow this: old ones, and pages that are not on https. */
export const supported = () => 'serviceWorker' in navigator && 'caches' in window;
export const isOn = async () => supported() && (await caches.has(CACHE)) && !!(await navigator.serviceWorker.getRegistration());

export async function turnOn() {
  try {
    await (await caches.open(CACHE)).addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    await navigator.serviceWorker.register('sw.js');
    await load();
  } catch (e) {
    await turnOff();
    throw e;
  }
}

export async function turnOff() {
  cities = null;
  zips = null;
  for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  await caches.delete(CACHE);
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

async function load(): Promise<City[]> {
  if (cities) return cities;
  const saved = supported() && (await caches.has(CACHE)) && (await (await caches.open(CACHE)).match('cities.json', { ignoreVary: true }));
  const res = saved || (await fetch('cities.json'));
  if (!res.ok) throw problem('The city list didn’t load. Try again.', 'offline');
  const data: { zones: string[]; cities: CityRow[] } = await res.json();
  cities = data.cities.map(([name, country, state, lat, lon, zone, others]) => ({
    keys: [fold(name), ...(others ? others.split('|') : [])],
    place: { name, state: state || null, country, lat, lon, zip: null, timezone: data.zones[zone] },
  }));
  return cities;
}

/** The ZIP code list. The offline copy has it; someone who switched offline on before the list existed gets it saved at their first ZIP search. */
async function loadZips(): Promise<ZipList> {
  if (zips) return zips;
  const cache = supported() && (await caches.has(CACHE)) ? await caches.open(CACHE) : null;
  let res = cache && (await cache.match('zips.json', { ignoreVary: true }));
  if (!res) {
    res = await fetch('zips.json').catch(() => null); // null: no internet
    if (!res?.ok) throw problem('The ZIP code list didn’t load. Check your internet and try again.', 'offline');
    if (cache) await cache.put('zips.json', res.clone());
  }
  zips = (await res.json()) as ZipList;
  return zips;
}

/** The place of a US ZIP code. The list has no time zones, so it takes the one of the nearest US city. */
async function findZip(zip: string): Promise<Place[]> {
  const found = (await loadZips())[zip];
  if (!found) return [];
  const [name, state, lat, lon] = found;
  const nearest = (await load()).filter((c) => c.place.country === 'US')
    .reduce((best, c) => (km({ lat, lon }, c.place) < km({ lat, lon }, best.place) ? c : best));
  return [{ name, state, country: 'US', lat, lon, zip, timezone: nearest.place.timezone }];
}

const STATES: Record<string, string> = { al: 'alabama', ak: 'alaska', az: 'arizona', ar: 'arkansas', ca: 'california', co: 'colorado', ct: 'connecticut', de: 'delaware', fl: 'florida', ga: 'georgia', hi: 'hawaii', id: 'idaho', il: 'illinois', in: 'indiana', ia: 'iowa', ks: 'kansas', ky: 'kentucky', la: 'louisiana', me: 'maine', md: 'maryland', ma: 'massachusetts', mi: 'michigan', mn: 'minnesota', ms: 'mississippi', mo: 'missouri', mt: 'montana', ne: 'nebraska', nv: 'nevada', nh: 'new hampshire', nj: 'new jersey', nm: 'new mexico', ny: 'new york', nc: 'north carolina', nd: 'north dakota', oh: 'ohio', ok: 'oklahoma', or: 'oregon', pa: 'pennsylvania', ri: 'rhode island', sc: 'south carolina', sd: 'south dakota', tn: 'tennessee', tx: 'texas', ut: 'utah', vt: 'vermont', va: 'virginia', wa: 'washington', wv: 'west virginia', wi: 'wisconsin', wy: 'wyoming', dc: 'district of columbia' };

async function find(query: string): Promise<Place[]> {
  const zip = query.trim().match(/^(\d{5})(-\d{4})?$/);
  if (zip) return findZip(zip[1]);
  if (/\d/.test(query)) throw problem('Only US ZIP codes work, such as 10001. Or try a city.', 'not_found');
  const [name, ...rest] = query.split(',').map(fold);
  const fits = (p: Place) => rest.every((w) => !w || [p.country, land(p.country), p.state].some((v) => v && fold(v) === w) || (p.state && fold(p.state) === STATES[w]) || (w === 'uk' && p.country === 'GB') || (w === 'usa' && p.country === 'US'));
  const all = await load();
  const found = all.filter((c) => c.keys[0] === name && fits(c.place));
  const others = found.length ? [] : all.filter((c) => c.keys.includes(name) && fits(c.place));
  return [...found, ...others].slice(0, 5).map((c) => c.place);
}

const lookup = async (query: string): Promise<Lookup> => ({ query, kind: 'city', results: await find(query) });

async function one(query: string): Promise<Place> {
  const [place] = await find(query);
  if (!place) throw problem(`“${query}” isn’t in the list of 34,000 cities.`, 'not_found');
  return place;
}

/** Answers an API call on this device. */
export async function answer(pathname: string, body?: { locations: string[] }): Promise<Batch | Lookup | Distance | Reverse> {
  if (body) {
    const items = await Promise.all(body.locations.map((query) => lookup(query).then((result) => ({ query, result, error: null }), (e: Problem) => ({ query, result: null, error: { code: e.code, message: e.message } }))));
    return { items };
  }
  const url = new URL(pathname, 'http://device');
  const get = (k: string) => url.searchParams.get(k) ?? ''; // the page always sends every value
  if (url.pathname === '/geocode') return lookup(get('q'));
  if (url.pathname === '/distance') {
    const [from, to] = [await one(get('from')), await one(get('to'))];
    return { from, to, distance_km: +km(from, to).toFixed(1), bearing: +bearing(from, to).toFixed(1) };
  }
  const point = { lat: +get('lat'), lon: +get('lon') };
  const by = (await load()).map((c): [number, Place] => [km(point, c.place), c.place]);
  // The biggest place close by (the list runs from big to small), or else the nearest: a city, not one of its districts.
  const near = by.find(([d]) => d <= CLOSE_KM) || by.reduce((a, b) => (b[0] < a[0] ? b : a));
  return { ...point, timezone: near[0] < 300 ? near[1].timezone : null, results: near[0] <= NEAR_KM ? [near[1]] : [] };
}
