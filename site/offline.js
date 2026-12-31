// Search with no internet. When the switch is on, the page and a list of cities are kept in the browser,
// and answer() gives the same shapes as the API, worked out on this device.
import { bearing, km, land } from './geo.js';

const CACHE = 'offline-v1'; // the same name as in sw.js
const FILES = ['./', 'style.css', 'app.js', 'geo.js', 'globe.js', 'offline.js', 'cities.json', 'fonts/plus-jakarta-sans-latin-wght-normal.woff2', 'fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2'];
const NEAR_KM = 50;
const CLOSE_KM = 10;
let cities = null;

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
  for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  await caches.delete(CACHE);
}

const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

async function load() {
  if (cities) return cities;
  const saved = supported() && (await caches.has(CACHE)) && (await (await caches.open(CACHE)).match('cities.json', { ignoreVary: true }));
  const res = saved || (await fetch('cities.json'));
  if (!res.ok) throw problem('The city list didn’t load. Try again.', 'offline');
  const data = await res.json();
  cities = data.cities.map(([name, country, state, lat, lon, zone, others]) => ({
    keys: [fold(name), ...(others ? others.split('|') : [])],
    place: { name, state: state || null, country, lat, lon, zip: null, timezone: data.zones[zone] },
  }));
  return cities;
}

const problem = (message, code) => Object.assign(new Error(message), { code });
const STATES = { al: 'alabama', ak: 'alaska', az: 'arizona', ar: 'arkansas', ca: 'california', co: 'colorado', ct: 'connecticut', de: 'delaware', fl: 'florida', ga: 'georgia', hi: 'hawaii', id: 'idaho', il: 'illinois', in: 'indiana', ia: 'iowa', ks: 'kansas', ky: 'kentucky', la: 'louisiana', me: 'maine', md: 'maryland', ma: 'massachusetts', mi: 'michigan', mn: 'minnesota', ms: 'mississippi', mo: 'missouri', mt: 'montana', ne: 'nebraska', nv: 'nevada', nh: 'new hampshire', nj: 'new jersey', nm: 'new mexico', ny: 'new york', nc: 'north carolina', nd: 'north dakota', oh: 'ohio', ok: 'oklahoma', or: 'oregon', pa: 'pennsylvania', ri: 'rhode island', sc: 'south carolina', sd: 'south dakota', tn: 'tennessee', tx: 'texas', ut: 'utah', vt: 'vermont', va: 'virginia', wa: 'washington', wv: 'west virginia', wi: 'wisconsin', wy: 'wyoming', dc: 'district of columbia' };

async function find(query) {
  if (/\d/.test(query)) throw problem(document.querySelector('meta[name=api-base]').content === 'none' ? 'Postal codes aren’t in this free version. Try a city.' : 'Postal codes need the internet.', 'offline');
  const [name, ...rest] = query.split(',').map(fold);
  const fits = (p) => rest.every((w) => !w || [p.country, land(p.country), p.state].some((v) => v && fold(v) === w) || (p.state && fold(p.state) === STATES[w]) || (w === 'uk' && p.country === 'GB') || (w === 'usa' && p.country === 'US'));
  const all = await load();
  const found = all.filter((c) => c.keys[0] === name && fits(c.place));
  const others = found.length ? [] : all.filter((c) => c.keys.includes(name) && fits(c.place));
  return [...found, ...others].slice(0, 5).map((c) => c.place);
}

const lookup = async (query) => ({ query, kind: 'city', results: await find(query) });

async function one(query) {
  const [place] = await find(query);
  if (!place) throw problem(`“${query}” isn’t in the list of 34,000 cities.`, 'not_found');
  return place;
}

/** Answers an API call on this device. */
export async function answer(pathname, body) {
  if (body) {
    const items = await Promise.all(body.locations.map((query) => lookup(query).then((result) => ({ query, result, error: null }), (e) => ({ query, result: null, error: { code: e.code, message: e.message } }))));
    return { items };
  }
  const url = new URL(pathname, 'http://device');
  const get = (k) => url.searchParams.get(k);
  if (url.pathname === '/geocode') return lookup(get('q'));
  if (url.pathname === '/distance') {
    const [from, to] = [await one(get('from')), await one(get('to'))];
    return { from, to, distance_km: +km(from, to).toFixed(1), bearing: +bearing(from, to).toFixed(1) };
  }
  const point = { lat: +get('lat'), lon: +get('lon') };
  const by = (await load()).map((c) => [km(point, c.place), c.place]);
  // The biggest place close by (the list runs from big to small), or else the nearest: a city, not one of its districts.
  const near = by.find(([d]) => d <= CLOSE_KM) || by.reduce((a, b) => (b[0] < a[0] ? b : a));
  return { ...point, timezone: near[0] < 300 ? near[1].timezone : null, results: near[0] <= NEAR_KM ? [near[1]] : [] };
}
