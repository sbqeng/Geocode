// Pure helpers: the dotted world map, distances, daylight and formatting.
// DOTS rows are [latitude, columns, start, length, start, length, ...]: runs of land.
export const DOTS: number[][] = [[82,25,6,5],[80,31,7,2,10,4,17,1,23,1],[78,37,8,1,10,6],[76,44,9,1,15,5,29,1,33,3],[74,50,8,1,17,5,37,3],[72,56,8,1,10,3,14,2,19,5,36,1,40,8,50,1],[70,62,3,3,8,1,11,4,16,3,22,5,34,2,43,16,60,1],[68,67,0,1,3,9,13,1,15,3,19,2,24,4,36,5,43,24],[66,73,0,2,3,16,21,3,26,3,32,2,39,5,45,28],[64,79,4,16,21,1,24,1,28,3,35,1,42,2,45,34],[62,85,3,17,24,1,31,1,44,3,48,36],[60,90,3,5,9,12,26,2,46,4,52,32,85,1],[58,95,6,1,12,11,27,4,46,1,51,1,54,31,89,1],[56,101,5,1,13,13,29,4,49,1,54,1,56,33,94,2],[54,106,15,14,30,6,50,1,52,1,56,37,99,1],[52,111,16,14,31,7,52,1,54,2,57,43],[50,116,17,20,39,1,58,45],[48,120,18,20,40,2,59,49],[46,125,19,21,41,1,62,11,74,1,76,3,81,29],[44,129,20,20,64,3,68,1,70,5,79,2,83,30,115,2],[42,134,21,20,64,4,70,3,74,3,79,1,83,2,87,28,119,1],[40,138,21,20,66,3,72,1,77,1,79,9,89,26,116,2],[38,142,23,18,68,3,76,1,79,1,81,9,92,26,120,2,126,1],[36,146,24,18,73,4,88,34,124,2,128,2],[34,149,25,17,72,7,89,35,129,2],[32,153,27,15,72,11,85,2,91,37],[30,156,29,10,42,1,74,57],[28,159,29,8,43,1,74,27,102,31],[26,162,30,1,32,5,44,1,74,22,97,7,107,28],[24,164,31,1,33,4,75,23,99,9,113,23],[22,167,9,1,34,4,44,1,46,1,76,25,102,9,116,9,126,10],[20,169,11,1,35,4,42,1,48,1,77,25,103,9,119,6,128,6,136,1],[18,171,37,7,48,1,51,1,78,26,105,7,120,5,130,6,143,1],[16,173,40,4,79,26,107,5,122,3,132,7,144,1],[14,175,43,4,79,32,124,2,135,6,146,2],[12,176,46,1,80,29,125,2,136,1,138,3],[10,177,46,2,51,2,54,4,81,32,126,1,140,1],[8,178,50,10,83,31,128,1,138,1,149,3],[6,179,51,10,84,6,92,22,129,1,139,1,147,1,151,1],[4,180,51,13,94,20,138,1,140,2,147,2],[2,180,51,14,95,18,139,3,146,3],[0,180,50,15,95,16,140,2,145,4],[-2,180,50,18,95,16,140,2,145,3,150,1,156,1,158,2],[-4,180,49,22,96,14,141,2,147,1,156,6,166,1],[-6,179,49,23,96,13,142,1,158,5,164,1,166,1],[-8,178,50,22,95,13,143,3,157,3,161,1],[-10,177,50,21,95,13,147,1,149,1,161,1],[-12,176,50,20,95,13,153,2,157,1],[-14,175,50,19,93,14,111,1,151,3,156,1],[-16,173,51,17,92,14,108,2,146,6,154,2],[-18,171,52,15,91,12,106,3,144,11],[-20,169,52,14,91,10,105,2,140,14],[-22,167,51,13,90,10,104,2,137,16,160,1],[-24,164,50,11,89,9,102,2,134,17],[-26,162,49,10,88,8,132,18],[-28,159,48,10,86,8,130,17],[-30,156,47,9,85,6,128,16],[-32,153,46,8,84,5,126,5,133,8],[-34,149,45,7,82,2,122,2,130,7],[-36,146,44,6,130,4,143,1],[-38,142,42,6,126,3,140,1],[-40,138,41,4,136,1],[-42,134,39,4,121,1,131,1],[-44,129,38,3,125,1],[-46,125,36,3,120,2],[-48,120,35,3],[-50,116,34,2],[-52,111,32,2],[-54,106,31,2],[-56,101]];
import type { Point, Problem } from './types.js';

export const RAD = Math.PI / 180;
export const problem = (message: string, code?: string): Problem => Object.assign(new Error(message), { code });
export const LAND = DOTS.flatMap(([la, n, ...r]) => { const o: [number, number][] = []; for (let i = 0; i < r.length; i += 2) for (let k = 0; k < r[i + 1]; k++) o.push([la, -180 + (r[i] + k + 0.5) * 360 / n]); return o; });
export const CITIES = ([

  ['New York', 40.7128, -74.006], ['London', 51.5073, -0.1276],
  ['Paris', 48.8566, 2.3522], 
  ['Berlin', 52.517, 13.3889], ['Kyiv', 50.4501, 30.5234], ['Istanbul', 41.0082, 28.9784],
  ['Cairo', 30.0444, 31.2357], ['Lagos', 6.4551, 3.3942], ['Nairobi', -1.2921, 36.8219], ['Cape Town', -33.9249, 18.4241],
  ['Dubai', 25.2048, 55.2708], ['Mumbai', 19.076, 72.8777], ['Singapore', 1.3521, 103.8198], ['Seoul', 37.5665, 126.978], ['Tokyo', 35.6762, 139.6503],
  ['Sydney', -33.8688, 151.2093], ['Auckland', -36.8485, 174.7633], ['São Paulo', -23.5505, -46.6333], ['Buenos Aires', -34.6037, -58.3816],
  ['Mexico City', 19.4326, -99.1332], ['Toronto', 43.6535, -79.3839], ['San Francisco', 37.7749, -122.4194], ['Reykjavik', 64.1466, -21.9426], ['Honolulu', 21.3069, -157.8583],
] as [string, number, number][]).map(([name, lat, lon]) => ({ name, lat, lon }));
const NAMES = new Intl.DisplayNames(['en'], { type: 'region' });
/** A country's name from its two-letter code, or the code itself when it is unknown. */
export const land = (code: string): string => { try { return NAMES.of(code) ?? code; } catch { return code; } };
export const km = (a: Point, b: Point): number => { const x = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
export const bearing = (a: Point, b: Point): number => { const d = (b.lon - a.lon) * RAD, y = Math.sin(d) * Math.cos(b.lat * RAD), x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(d); return (Math.atan2(y, x) / RAD + 360) % 360; };
export const path = (a: Point, b: Point, n: number): [number, number][] => { const v = (p: Point) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)], A = v(a), B = v(b), w = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))) || 1e-6; return Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = i / n, p = Math.sin((1 - t) * w) / Math.sin(w), q = Math.sin(t * w) / Math.sin(w), c = A.map((x, j) => p * x + q * B[j]); return [Math.asin(Math.max(-1, Math.min(1, c[2]))) / RAD, Math.atan2(c[1], c[0]) / RAD]; }); };
export const sunNow = () => { const d = new Date(), day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5; return { lat: -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10)), lon: -15 * (d.getUTCHours() + d.getUTCMinutes() / 60 - 12) }; };
export const isDay = (la: number, lo: number, s: Point): boolean => Math.sin(la * RAD) * Math.sin(s.lat * RAD) + Math.cos(la * RAD) * Math.cos(s.lat * RAD) * Math.cos((lo - s.lon) * RAD) > 0;
export const dms = (v: number, p: string, n: string): string => { const t = Math.round(Math.abs(v) * 3600); return Math.floor(t / 3600) + '° ' + Math.floor(t / 60) % 60 + '′ ' + t % 60 + '″ ' + (v < 0 ? n : p); };
export const LANGS = ['curl', 'Python', 'JavaScript', 'Java', 'C#', 'C', 'C++', 'Go', 'PHP', 'Ruby', 'Kotlin', 'Swift'] as const;
export type Language = (typeof LANGS)[number];
export const CODE: Record<Language, (url: string) => string> = {
  'curl': (u) => `curl "${u}"`,
  'Python': (u) => `import requests\n\nurl = "${u}"\ndata = requests.get(url, timeout=10).json()\nprint(data)`,
  'JavaScript': (u) => `const url = "${u}";\nconst data = await fetch(url).then((r) => r.json());\nconsole.log(data);`,
  'Java': (u) => `import java.net.URI;\nimport java.net.http.*;\n\nclass Mapoleo {\n  public static void main(String[] args) throws Exception {\n    var url = URI.create("${u}");\n    var request = HttpRequest.newBuilder(url).build();\n    var response = HttpClient.newHttpClient()\n        .send(request, HttpResponse.BodyHandlers.ofString());\n    System.out.println(response.body());\n  }\n}`,
  'C#': (u) => `using System;\nusing System.Net.Http;\n\nvar url = "${u}";\nusing var http = new HttpClient();\nConsole.WriteLine(await http.GetStringAsync(url));`,
  'C': (u) => `#include <curl/curl.h>\n\nint main(void) {\n  CURL *curl = curl_easy_init();\n  if (!curl) return 1;\n  curl_easy_setopt(curl, CURLOPT_URL,\n      "${u}");\n  CURLcode result = curl_easy_perform(curl);\n  curl_easy_cleanup(curl);\n  return (int)result;\n}`,
  'C++': (u) => `#include <curl/curl.h>\n#include <memory>\n\nint main() {\n  std::unique_ptr<CURL, decltype(&curl_easy_cleanup)>\n      curl(curl_easy_init(), curl_easy_cleanup);\n  if (!curl) return 1;\n  curl_easy_setopt(curl.get(), CURLOPT_URL,\n      "${u}");\n  return static_cast<int>(curl_easy_perform(curl.get()));\n}`,
  'Go': (u) => `package main\n\nimport (\n  "io"\n  "net/http"\n  "os"\n)\n\nfunc main() {\n  url := "${u}"\n  res, err := http.Get(url)\n  if err != nil {\n    panic(err)\n  }\n  defer res.Body.Close()\n  io.Copy(os.Stdout, res.Body)\n}`,
  'PHP': (u) => `<?php\n$url = "${u}";\n$data = json_decode(file_get_contents($url), true);\nprint_r($data);`,
  'Ruby': (u) => `require "json"\nrequire "net/http"\n\nurl = URI("${u}")\nputs JSON.parse(Net::HTTP.get(url))`,
  'Kotlin': (u) => `import java.net.URI\n\nfun main() {\n  val url = "${u}"\n  println(URI(url).toURL().readText())\n}`,
  'Swift': (u) => `import Foundation\n\nlet url = URL(string: "${u}")!\nlet (data, _) = try await URLSession.shared.data(from: url)\nprint(String(decoding: data, as: UTF8.self))`,
};
export const tokens = (text: string, col: Record<'t' | 's' | 'k' | 'n', string>) => { const re = /("(?:[^"\\]|\\.)*")|\b(import|const|await|class|public|static|void|throws|var|new|using|int|if|return|package|func|defer|require|fun|val|let|try|print|curl|as|true|null)\b|(-?\b\d+(?:\.\d+)?\b)/g; const o: { t: string; c: string }[] = []; let i = 0, m: RegExpExecArray | null; while ((m = re.exec(text))) { if (m.index > i) o.push({ t: text.slice(i, m.index), c: col.t }); o.push({ t: m[0], c: m[1] ? col.s : m[2] ? col.k : col.n }); i = re.lastIndex; } if (i < text.length) o.push({ t: text.slice(i), c: col.t }); return o; };
export const mid = (ps: Point[]): Point => { const v = [0, 0, 0]; ps.forEach((p) => { v[0] += Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD); v[1] += Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD); v[2] += Math.sin(p.lat * RAD); }); return { lat: Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD, lon: Math.atan2(v[1], v[0]) / RAD }; };

const at = (hour: number) => { const a = (hour - 12) * Math.PI / 12; return [100 + 84 * Math.sin(a), 100 - 84 * Math.cos(a)].map((v) => v.toFixed(2)); };
const hhmm = (hour: number) => { const m = Math.round(((hour % 24) + 24) % 24 * 60) % 1440; return [Math.floor(m / 60), m % 60].map((v) => String(v).padStart(2, '0')).join(':'); };
/** The 24-hour dial, midnight at the bottom: the arc of daylight at a point, and where its local hour sits. */
export function sunDial(p: Point, hour: number) {
  const sun = sunNow();
  const x = -Math.tan(p.lat * RAD) * Math.tan(sun.lat * RAD);
  const half = x >= 1 ? 0 : x <= -1 ? 12 : Math.acos(x) / RAD / 15;
  const noon = hour - (((p.lon - sun.lon + 540) % 360 + 360) % 360 - 180) / 15;
  const now = at(hour);
  if (half === 0) return { now, arc: '', text: 'The sun stays down today' };
  if (half === 12) return { now, arc: `M${at(noon)}A84 84 0 1 1 ${at(noon + 12)}A84 84 0 1 1 ${at(noon)}`, text: 'The sun stays up today' };
  return { now, arc: `M${at(noon - half)}A84 84 0 ${half > 6 ? 1 : 0} 1 ${at(noon + half)}`, text: `Sun up about ${hhmm(noon - half)}, down ${hhmm(noon + half)}` };
}
