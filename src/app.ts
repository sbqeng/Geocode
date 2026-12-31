import { CITIES, CODE, LANGS, dms, isDay, km, land, mid, sunDial, sunNow, tokens, problem, type Language } from './geo.js';
import { createGlobe, type Theme } from './globe.js';
import * as offline from './offline.js';
import type { Batch, Distance, Lookup, Pin, Place, Point, Problem, Reverse } from './types.js';

/** What the visitor asked for. */
type Ask =
  | { kind: 'point'; lat: number; lon: number }
  | { kind: 'list'; places: string[] }
  | { kind: 'route'; from: string; to: string }
  | { kind: 'place'; q: string };
type Row = { query: string; place: Place | undefined; error: string };
/** The answer that is on the screen. */
type View = { url: string } & (
  | { kind: 'place'; body: Lookup; places: Place[] }
  | { kind: 'route'; body: Distance; pins: Place[]; title: string }
  | { kind: 'point'; body: Reverse; pins: Pin[]; title: string }
  | { kind: 'list'; body: Lookup; pins: Place[]; rows: Row[]; title: string }
);

/** The element with this id. The page always has it, so a missing one is a programming mistake. */
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const meta = (name: string) => document.querySelector<HTMLMetaElement>(`meta[name=${name}]`)!;
const HOST = meta('api-base').content;
const STATIC = HOST === 'none'; // no back end: every answer comes from the city list, worked out in the browser
const BASE = (HOST || location.origin).replace(/\/$/, '');
const API = BASE + '/api/v1';
const MAX_LIST = 50;
const EXAMPLES = ['Dubai to Tokyo', 'Madison', '64.15, -21.94', 'Berlin; Cairo; Lagos'];

const state: { asked: string; view: View | null; sel: number; lang: Language; from: string; rows: Row[] | null } =
  { asked: '', view: null, sel: 0, lang: 'Python', from: 'London', rows: null };
const stored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private window: the choice lasts until the page closes */ } };
let request = 0;
let fromDevice = false; // the last answer was worked out offline

// ---------- Reading the question

export function read(text: string): Ask {
  const q = text.trim();
  const m = q.match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) return { kind: 'point', lat: +m[1], lon: +m[2] };
  if (/[;\n]/.test(q)) return { kind: 'list', places: q.split(/[;\n]/).map((s) => s.trim()).filter(Boolean) };
  const r = q.split(/\s+to\s+/i);
  if (r.length === 2 && r[0] && r[1]) return { kind: 'route', from: r[0], to: r[1] };
  return { kind: 'place', q };
}

async function call<T>(pathname: string, body?: { locations: string[] }): Promise<T> {
  if (STATIC) return offline.answer(pathname, body) as Promise<T>;
  let res: Response;
  try {
    res = await fetch(API + pathname, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    if (await offline.isOn()) {
      const data = await offline.answer(pathname, body);
      fromDevice = true;
      return data as T;
    }
    throw problem('Can’t reach the service. Check your connection.', 'offline');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw problem(data?.error?.message || 'That couldn’t be read. Check it and try again.', data?.error?.code);
  return data;
}

const where = (p: Place) => [p.state, p.country && (land(p.country) || p.country)].filter(Boolean).join(', ');
const full = (p: Place) => [p.name, where(p)].filter(Boolean).join(', ');
const enc = encodeURIComponent;

async function lookup(ask: Ask): Promise<View> {
  if (ask.kind === 'route') {
    const url = `/distance?from=${enc(ask.from)}&to=${enc(ask.to)}`;
    const body = await call<Distance>(url);
    return { kind: 'route', url, body, pins: [body.from, body.to], title: `${body.from.name} to ${body.to.name}` };
  }
  if (ask.kind === 'point') {
    const url = `/reverse?lat=${ask.lat}&lon=${ask.lon}`;
    const body = await call<Reverse>(url);
    const near = body.results[0];
    return { kind: 'point', url, body, title: near ? full(near) : 'No town at this point', pins: [{ name: near ? near.name : 'Your point', lat: ask.lat, lon: ask.lon, timezone: body.timezone }] };
  }
  if (ask.kind === 'list') {
    if (ask.places.length > MAX_LIST) throw new Error(`That’s ${ask.places.length} places. The limit is ${MAX_LIST} at a time.`);
    const { items } = await call<Batch>('/geocode/batch', { locations: ask.places });
    const rows = items.map((i) => ({ query: i.query, place: i.result?.results[0], error: i.error?.message || 'Not found' }));
    const first = items.find((i) => i.result?.results.length);
    if (!first?.result) throw new Error(rows[0]?.error === 'Not found' ? 'None of these places were found.' : rows[0]?.error || 'The list is empty.');
    const pins = rows.flatMap((r) => (r.place ? [r.place] : []));
    return { kind: 'list', url: `/geocode?q=${enc(first.query)}`, body: first.result, pins, rows, title: `${pins.length} of ${rows.length} places found` };
  }
  const url = `/geocode?q=${enc(ask.q)}`;
  const body = await call<Lookup>(url);
  if (!body.results.length) throw new Error(`No place found for “${ask.q}”.`);
  return { kind: 'place', url, body, places: body.results };
}

async function run(text: string) {
  if (!text.trim()) return;
  const mine = ++request;
  const ask = read(text);
  $<HTMLInputElement>('q').value = ask.kind === 'list' ? ask.places.join('; ') : text.trim();
  $('answer').textContent = 'Looking…';
  fromDevice = false;
  $('source').hidden = true;
  try {
    let view: View;
    try {
      view = await lookup(ask);
    } catch (e) {
      // "to" can also be part of a name, so a failed route gets a second try as a place.
      if (ask.kind !== 'route' || (e as Problem).code !== 'not_found') throw e;
      view = await lookup({ kind: 'place', q: text.trim() }).catch(() => { throw e; });
    }
    if (mine !== request) return;
    Object.assign(state, { view, sel: 0, asked: $<HTMLInputElement>('q').value });
    if (view.kind === 'list') state.rows = view.rows;
    render();
    globe.spin(mid(pins()));
  } catch (e) {
    if (mine === request) $('answer').textContent = (e as Error).message;
  }
}

// ---------- Showing the answer

const note = (text: string) => { $('demo').textContent = text; $('demo').hidden = false; };
const pins = (): Pin[] => (!state.view ? [] : state.view.kind === 'place' ? [state.view.places[state.sel]] : state.view.pins);
/** The place that the tiles describe: the end of a route, else the chosen one. Call only with an answer on screen. */
const target = (): Pin => (state.view?.kind === 'route' ? state.view.pins[1] : pins()[0]);
const num = (x: number) => Math.round(x).toLocaleString('en-US');

const FORMATS: Record<string, (p: Point) => string> = {
  Decimal: (p) => `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`,
  Degrees: (p) => `${dms(p.lat, 'N', 'S')}, ${dms(p.lon, 'E', 'W')}`,
  GeoJSON: (p) => JSON.stringify({ type: 'Point', coordinates: [p.lon, p.lat] }),
  'Map link': (p) => `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=12/${p.lat}/${p.lon}`,
};

type Choice = { label: string; on?: boolean; go: () => void };
function buttons(box: HTMLElement, items: Choice[]) {
  box.replaceChildren(...items.map(({ label, on, go }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(!!on));
    b.onclick = () => {
      const i = [...box.children].indexOf(b);
      go();
      (box.children[i] as HTMLElement | undefined)?.focus();
    };
    return b;
  }));
}

function colour(pre: HTMLElement, text: string) {
  pre.replaceChildren(...tokens(text, { t: '', s: 's', k: 'k', n: 'n' }).map(({ t, c }) => {
    const span = document.createElement('span');
    span.className = c;
    span.textContent = t;
    return span;
  }));
}

function renderChips() {
  const { view, asked, sel } = state;
  const items: Choice[] = view?.kind === 'place' && view.places.length > 1
    ? view.places.map((p, i): Choice => ({ label: [p.name, p.state || (p.country && land(p.country))].filter(Boolean).join(', '), on: i === sel, go: () => { state.sel = i; render(); globe.spin(p); } })).concat({ label: EXAMPLES[0], go: () => run(EXAMPLES[0]) })
    : EXAMPLES.map((label) => ({ label, on: label === asked, go: () => run(label) }));
  buttons($('chips'), items);
}

function renderClock() {
  if (!state.view) return;
  const p = target();
  const day = isDay(p.lat, p.lon, sunNow());
  let time: string | null | undefined;
  try {
    time = p.timezone && new Intl.DateTimeFormat('en-GB', { timeZone: p.timezone, hour: '2-digit', minute: '2-digit' }).format(new Date());
  } catch { /* an unknown zone name: show daylight only */ }
  $('clock-head').textContent = `Right now ${p.name === 'Your point' ? 'at your point' : 'in ' + p.name}`;
  $('time').textContent = time || '';
  $('light').textContent = day ? 'daylight' : 'night';
  $('clock').setAttribute('aria-label', [time, day ? 'daylight' : 'night'].filter(Boolean).join(', '));
  const [h, m] = (time || '0:0').split(':').map(Number);
  const dial = sunDial(p, h + m / 60);
  $('day').setAttribute('d', time ? dial.arc : '');
  $('now').setAttribute('cx', String(dial.now[0]));
  $('now').setAttribute('cy', String(dial.now[1]));
  $('now').style.display = time ? '' : 'none';
  $('sun').textContent = time ? dial.text : '';
}

function renderCode() {
  const { view, lang } = state;
  buttons($('langs'), LANGS.map((label) => ({ label, on: label === lang, go: () => { state.lang = label; renderCode(); } })));
  if (!view) return;
  if (STATIC) return renderFile(view);
  colour($('code'), CODE[lang](API + view.url));
  colour($('json'), JSON.stringify(view.body, null, 2));
  $('code-note').textContent = view.kind === 'list' ? 'Shows the first place found on the list.' : '';
  $('copy-code').textContent = `Copy ${lang} code`;
}

/** With no API to call, the code section offers the free file of the place's country instead. */
let shownFile = '';
async function renderFile(view: View) {
  const results = 'results' in view.body ? view.body.results : [];
  const code = target().country || results[0]?.country;
  const url = new URL(`data/${code || 'index'}.json`, document.baseURI).href;
  $('code-head').textContent = code ? `Cities in ${land(code)}, for your code` : 'City files for your code';
  $('code-note').textContent = 'A free file, made from GeoNames data. Please credit GeoNames when you use it.';
  $('copy-code').textContent = `Copy ${state.lang} code`;
  colour($('code'), CODE[state.lang](url));
  if (shownFile === url) return;
  shownFile = url;
  $('json').textContent = '';
  try {
    const text = await (await fetch(url)).text();
    if (shownFile === url) colour($('json'), text.split('\n').slice(0, 12).join('\n') + '\n…');
  } catch {
    shownFile = '';
    $('json').textContent = 'This file needs the internet.';
  }
}

function renderCoord() {
  $('formats').replaceChildren(...Object.entries(FORMATS).map(([label, format]) => {
    const button = document.createElement('button');
    const [name, act, value] = ['span', 'b', 'code'].map((tag) => document.createElement(tag));
    button.type = 'button';
    button.disabled = !state.view;
    name.textContent = label;
    act.textContent = 'Copy';
    // A long value breaks after its punctuation, not in the middle of a word.
    if (state.view) value.append(...format(target()).split(/(?<=[?&#:]|\.org)(?!\/)/).flatMap((part) => [part, document.createElement('wbr')]));
    button.append(name, act, value);
    button.onclick = () => copy(act, value.textContent ?? '');
    return button;
  }));
}

function renderDistance() {
  const { view } = state;
  if (!view) return;
  const start = view.kind === 'route' ? view.pins[0] : CITIES.find((c) => c.name === state.from)!; // chosen from CITIES
  const names = [...new Set([...CITIES.map((c) => c.name), start.name])].sort((a, b) => a.localeCompare(b));
  $('from').replaceChildren(...names.map((n) => new Option(n, n, false, n === start.name)));
  $('dist-to').textContent = `To ${target().name === 'Your point' ? 'your point' : target().name}`;
  $('dist').textContent = `${num(km(start, target()))} km`;
}

function renderList() {
  const lines = $<HTMLTextAreaElement>('list').value.split('\n').filter((l) => l.trim()).length;
  $('list-count').textContent = lines > MAX_LIST ? `${lines} places. Remove ${lines - MAX_LIST} to run the list.` : `${lines} of ${MAX_LIST} places`;
  $<HTMLButtonElement>('run-list').disabled = !lines || lines > MAX_LIST;
  $('copy-csv').hidden = !state.rows;
  $('list-out').replaceChildren(...(state.rows || []).map((r) => {
    const li = document.createElement('li');
    const name = document.createElement('b');
    const value = document.createElement('span');
    name.textContent = r.place ? full(r.place) : r.query;
    value.textContent = r.place ? FORMATS.Decimal(r.place) : r.error;
    li.append(name, value);
    return li;
  }));
}

function render() {
  const { view, sel } = state;
  if (!view) return;
  $('answer').textContent = view.kind === 'place' ? full(view.places[sel]) : view.title;
  $('coord-head').textContent = target().name;
  $('globe').setAttribute('aria-label', `Globe with ${pins().map((p) => p.name).join(', ')} marked`);
  renderChips();
  renderClock();
  renderCoord();
  renderDistance();
  renderCode();
  renderList();
  $('source').hidden = !fromDevice;
  globe.draw();
}

// ---------- The globe and the theme

const globe = createGlobe($<HTMLCanvasElement>('globe'), {
  view: () => ({ pins: pins(), route: state.view?.kind === 'route' }),
  pick: (lat, lon) => run(`${lat.toFixed(2)}, ${lon.toFixed(2)}`),
});

// The page follows the device's own setting until someone picks a theme.
const THEMES: Theme[] = ['day', 'night'];
const system = matchMedia('(prefers-color-scheme: dark)');
function setTheme(choice: string | null) {
  const theme: Theme = choice === 'day' || choice === 'night' ? choice : system.matches ? 'night' : 'day';
  document.documentElement.dataset.theme = theme;
  meta('theme-color').content = theme === 'night' ? '#0b1020' : '#eaf3ff';
  for (const name of THEMES) $(name + '-theme').setAttribute('aria-pressed', String(name === theme));
  globe.setTheme(theme);
}
for (const name of THEMES) $(name + '-theme').onclick = () => { store('theme', name); setTheme(name); };
system.onchange = () => setTheme(stored('theme'));

// ---------- With no signal

async function renderOffline(busy = false, note?: string) {
  const on = await offline.isOn();
  $('offline').setAttribute('aria-checked', String(on));
  $<HTMLButtonElement>('offline').disabled = busy || !offline.supported();
  $('offline-text').textContent = note || (!offline.supported() ? 'This needs a secure address (https) and an up-to-date browser.'
    : on ? 'Saved. You can now search 34,000 cities and towns on this device, with no internet.'
      : 'Switch on to save 34,000 cities and towns to this device (about 4 MB). Then search them with no internet.');
}
$('offline').onclick = async () => {
  const on = await offline.isOn();
  await renderOffline(true, on ? 'Removing…' : 'Saving to this device…');
  let note: string | undefined;
  try { await (on ? offline.turnOff() : offline.turnOn()); } catch { note = 'That didn’t save. Check your connection and free space, then try again.'; }
  renderOffline(false, note);
};
const signal = () => { $('signal').hidden = navigator.onLine; };
addEventListener('online', signal);
addEventListener('offline', signal);
signal();
renderOffline();


// ---------- Lists, files and copying

/** The places in a CSV: the column named place, city, location or address if there is one, else whole lines. */
export function fromCsv(text: string): string[] {
  const cells = (line: string) => {
    const out: string[] = [], next = /(?:"((?:[^"]|"")*)"|([^,]*))(,|$)/y; // one cell and the comma after it
    let m: RegExpExecArray;
    do {
      m = next.exec(line)!; // the pattern also matches nothing, so there is always a match
      out.push((m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]).trim());
    } while (m[3]);
    return out;
  };
  const rows = text.replace(/^\ufeff/, '').split(/\r?\n/).filter((l) => l.trim()).map(cells);
  if (!rows.length) return [];
  const col = rows[0].findIndex((h) => /^(place|city|location|address|query)s?$/i.test(h));
  return (col < 0 ? rows.map((r) => r.filter(Boolean).join(', ')) : rows.slice(1).map((r) => r[col] || '')).filter(Boolean);
}

const cell = (v: unknown) => {
  let s = String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s; // spreadsheets would run it as a formula
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

async function copy(button: HTMLElement, text: string) {
  const label = button.textContent;
  let said = 'Copied';
  try { await navigator.clipboard.writeText(text); } catch { said = 'Copy blocked'; }
  button.textContent = said;
  setTimeout(() => { if (button.textContent === said) button.textContent = label; }, 1500);
}

$('search').onsubmit = (e) => { e.preventDefault(); run($<HTMLInputElement>('q').value); };
$('from').onchange = (e) => {
  const from = (e.target as HTMLSelectElement).value;
  const ask = read(state.asked);
  if (state.view?.kind === 'route' && ask.kind === 'route') run(`${from} to ${ask.to}`);
  else { state.from = from; renderDistance(); }
};
$('copy-code').onclick = () => state.view && copy($('copy-code'), $('code').textContent ?? '');
$('list').oninput = () => { state.rows = null; renderList(); };
$('run-list').onclick = () => run($<HTMLTextAreaElement>('list').value + '\n;');
$('copy-csv').onclick = () => copy($('copy-csv'), ['query,name,state,country,latitude,longitude,error', ...(state.rows ?? []).map(({ query, place: p, error }) => [query, p?.name, p?.state, p?.country, p?.lat, p?.lon, p ? '' : error].map(cell).join(','))].join('\n'));
$('open-csv').onclick = () => $('csv').click();
$('csv').onchange = async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  $<HTMLTextAreaElement>('list').value = fromCsv(await file.text()).join('\n');
  input.value = '';
  state.rows = null;
  renderList();
  if (!$<HTMLButtonElement>('run-list').disabled) run($<HTMLTextAreaElement>('list').value + '\n;');
};
$<HTMLAnchorElement>('docs').href = STATIC ? 'data/index.json' : BASE + '/docs';
if (STATIC) $('docs').textContent = 'See the list of country files';

renderChips();
renderCoord();
renderCode();
renderList();
setInterval(() => { renderClock(); globe.draw(); }, 20000);
setTheme(stored('theme'));
if (STATIC) note('Free test version. It finds 34,000 cities and towns of 15,000 people or more, plus US ZIP codes. Other postal codes and smaller places are not included.');
else call<{ demo?: boolean }>('/health').then((h) => { if (h.demo) note('Demo with sample places. Not connected to live data.'); }).catch(() => {});
document.fonts?.ready.then(globe.draw);
run(EXAMPLES[0]);
