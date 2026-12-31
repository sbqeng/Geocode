// The glass globe: a see-through ball of dots that spins to each answer. Drag to spin, click to read a point.
import { LAND, RAD, isDay, path, sunNow } from './geo.js';
import type { Pin, Point } from './types.js';

type Glow = [inner: string, outer: string];
type Look = {
  ball: [number, string][]; warm: Glow; shadow: Glow; shine: Glow;
  lit: string; dark: string; far: string; rim: string; arc: string; light: string; pin: string; ink: string;
};
export type Theme = 'day' | 'night';
/** Turns a latitude and longitude into [x, y, depth] on the canvas. */
type Projector = (lat: number, lon: number, up?: number) => [number, number, number];
type Size = { c: number; cy: number; R: number };
type Options = { view: () => { pins: Pin[]; route: boolean }; pick: (lat: number, lon: number) => void };

// Ball stops run from the lit corner to the rim.
const LOOKS: Record<Theme, Look> = {
  day: {
    ball: [[0, 'rgba(255,255,255,.85)'], [0.35, 'rgba(176,214,255,.55)'], [0.72, 'rgba(160,130,255,.5)'], [0.93, 'rgba(96,52,232,.62)'], [1, 'rgba(255,170,200,.85)']],
    warm: ['rgba(255,190,150,.75)', 'rgba(255,190,150,0)'], shadow: ['rgba(74,34,212,.42)', 'rgba(74,34,212,0)'], shine: ['rgba(255,255,255,.95)', 'rgba(255,255,255,0)'],
    lit: '#ffffff', dark: '#2b1a94', far: '#4a22d4', rim: 'rgba(255,255,255,.9)', arc: '#ff6a2b', light: '#ffffff', pin: '#17143a', ink: '#ffffff',
  },
  night: {
    ball: [[0, 'rgba(110,190,255,.5)'], [0.35, 'rgba(44,84,160,.75)'], [0.72, 'rgba(24,44,98,.88)'], [0.93, 'rgba(40,40,130,.9)'], [1, 'rgba(95,227,220,.85)']],
    warm: ['rgba(120,70,255,.5)', 'rgba(120,70,255,0)'], shadow: ['rgba(95,227,220,.3)', 'rgba(95,227,220,0)'], shine: ['rgba(190,245,255,.5)', 'rgba(190,245,255,0)'],
    lit: '#8ff5ee', dark: '#7f97e0', far: '#8ff5ee', rim: 'rgba(190,255,250,.8)', arc: '#ffd166', light: '#ffffff', pin: '#ffd166', ink: '#0b1020',
  },
};
const FONT = '700 15px "Plus Jakarta Sans", sans-serif';
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** view() gives { pins, route }; pick(lat, lon) is called on a click. */
export function createGlobe(canvas: HTMLCanvasElement, { view, pick }: Options) {
  const g = canvas.getContext('2d')!; // every browser has a 2D canvas
  const rot = { lat: 15, lon: 60 };
  let look = LOOKS.day, scale = 0, frame = 0, time = 0;
  let drag: { x: number; y: number; lat: number; lon: number; far: boolean } | null = null;

  const size = () => { const c = canvas.clientWidth / 2; return { c, cy: c * 0.96, R: c * 0.8 }; };
  const sway = () => (still.matches || drag ? 0 : 4 * Math.sin(time / 4500));

  function projector(): Projector {
    const { c, cy, R } = size(), q = rot.lat * RAD, turn = rot.lon + sway();
    return (lat, lon, up = 1) => {
      const p = lat * RAD, l = (lon - turn) * RAD;
      return [c + up * R * Math.cos(p) * Math.sin(l), cy - up * R * (Math.cos(q) * Math.sin(p) - Math.sin(q) * Math.cos(p) * Math.cos(l)), Math.sin(q) * Math.sin(p) + Math.cos(q) * Math.cos(p) * Math.cos(l)];
    };
  }

  function pointAt(px: number, py: number): Point | null {
    const { c, cy, R } = size(), x = (px - c) / R, y = (cy - py) / R, d = x * x + y * y;
    if (d > 1) return null;
    const z = Math.sqrt(1 - d), q = rot.lat * RAD;
    const lat = Math.asin(z * Math.sin(q) + y * Math.cos(q)) / RAD;
    const lon = rot.lon + sway() + Math.atan2(x, z * Math.cos(q) - y * Math.sin(q)) / RAD;
    return { lat, lon: ((lon + 180) % 360 + 360) % 360 - 180 };
  }

  const disc = (x: number, y: number, r: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const glow = (x: number, y: number, r: number, [inner, outer]: Glow) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, inner); s.addColorStop(1, outer); return s; };

  function drawBall({ c, cy, R }: Size) {
    g.save();
    g.translate(c, cy + R * 1.13);
    g.scale(1, 0.13);
    disc(0, 0, R * 0.9, glow(0, 0, R * 0.9, look.shadow));
    g.restore();
    const ball = g.createRadialGradient(c - R * 0.35, cy - R * 0.45, R * 0.05, c, cy, R);
    look.ball.forEach(([k, v]) => ball.addColorStop(k, v));
    disc(c, cy, R, ball);
    disc(c, cy, R, glow(c + R * 0.45, cy + R * 0.55, R * 0.75, look.warm));
  }

  function drawLand(at: Projector, R: number) {
    const sun = sunNow();
    for (const back of [true, false]) {
      for (const [lat, lon] of LAND) {
        const [x, y, z] = at(lat, lon);
        if (back ? z > -0.03 : z < 0.03) continue;
        const day = isDay(lat, lon, sun);
        g.globalAlpha = back ? 0.2 : day ? 0.97 : 0.75;
        disc(x, y, R * 0.0125 * (0.42 + 0.58 * Math.abs(z)) * (back ? 0.8 : 1), back ? look.far : day ? look.lit : look.dark);
      }
    }
    g.globalAlpha = 1;
  }

  function drawShine({ c, cy, R }: Size) {
    g.save();
    g.translate(c - R * 0.42, cy - R * 0.62);
    g.rotate(-0.62);
    g.scale(1, 0.42);
    disc(0, 0, R * 0.36, glow(0, 0, R * 0.36, look.shine));
    g.restore();
    g.strokeStyle = look.rim;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(c, cy, R - 2, 0.2, 1.5);
    g.stroke();
  }

  /** The route rises off the globe, with a light travelling along it. */
  function drawRoute(at: Projector, [a, b]: Pin[]) {
    const points = path(a, b, 80);
    const line = points.map(([lat, lon], i) => at(lat, lon, 1 + 0.16 * Math.sin(Math.PI * i / (points.length - 1))));
    const seen = (p: number[]) => p[2] > -0.05;
    g.strokeStyle = look.arc;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    line.forEach((p, i) => { if (seen(p)) g[i && seen(line[i - 1]) ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    g.stroke();
    if (still.matches) return;
    const head = Math.floor((time / 2600 % 1) * (line.length - 1));
    for (let i = 0; i < 14; i++) {
      const p = line[head - i];
      if (!p || !seen(p)) continue;
      g.globalAlpha = 1 - i / 14;
      disc(p[0], p[1], 7 - i * 0.4, look.light);
    }
    g.globalAlpha = 1;
  }

  function drawPins(at: Projector, pins: Pin[]) {
    const boxes: [number, number, number][] = [];
    const w = canvas.clientWidth, few = pins.length < 3, beat = still.matches ? 0.4 : time / 1800 % 1;
    g.font = FONT;
    g.textBaseline = 'middle';
    for (const p of pins) {
      const [x, y, z] = at(p.lat, p.lon);
      if (z < 0.05) continue;
      if (few) {
        g.strokeStyle = look.pin;
        g.lineWidth = 2;
        g.globalAlpha = 1 - beat;
        g.beginPath();
        g.arc(x, y, 8 + 26 * beat, 0, 7);
        g.stroke();
        g.globalAlpha = 1;
      }
      disc(x, y, few ? 8 : 6, look.pin);
      const tw = g.measureText(p.name).width + 24, bx = Math.max(4, Math.min(w - tw - 4, x - tw / 2)), by = y < 56 ? y + 18 : y - 52;
      if (boxes.some(([a, b, c]) => bx < a + c && bx + tw > a && Math.abs(by - b) < 34)) continue;
      boxes.push([bx, by, tw]);
      g.beginPath();
      g.roundRect(bx, by, tw, 32, 16);
      g.fill();
      g.fillStyle = look.ink;
      g.fillText(p.name, bx + 12, by + 17);
    }
  }

  function draw() {
    if (!scale) return;
    const s = size(), at = projector(), { pins, route } = view();
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    drawBall(s);
    drawLand(at, s.R);
    drawShine(s);
    if (route) drawRoute(at, pins);
    drawPins(at, pins);
  }

  function spin(p: Point) {
    cancelAnimationFrame(frame);
    const from = { ...rot }, turn = ((p.lon - from.lon + 540) % 360 + 360) % 360 - 180, tilt = Math.max(-55, Math.min(55, p.lat * 0.8)) - from.lat, t0 = performance.now();
    const step = (t: number) => {
      const k = still.matches ? 1 : Math.min(1, Math.max(0, (t - t0) / 1100)), e = 1 - (1 - k) ** 3;
      rot.lat = from.lat + tilt * e;
      rot.lon = from.lon + turn * e;
      draw();
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  canvas.onpointerdown = (e) => { cancelAnimationFrame(frame); rot.lon += sway(); drag = { x: e.clientX, y: e.clientY, lat: rot.lat, lon: rot.lon, far: false }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) drag.far = true;
    if (!drag.far) return;
    rot.lon = drag.lon - dx * 0.35;
    rot.lat = Math.max(-80, Math.min(80, drag.lat + dy * 0.35));
    draw();
  };
  canvas.onpointerup = (e) => {
    const p = drag && !drag.far && pointAt(e.offsetX, e.offsetY);
    drag = null;
    rot.lon -= sway(); // so that the slow sway starts again from where the globe was left
    if (p) pick(p.lat, p.lon);
  };
  canvas.onpointercancel = () => { drag = null; };

  new ResizeObserver(() => {
    scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    draw();
  }).observe(canvas);

  // The slow sway, at 30 frames a second, only while the globe can be seen.
  let seen = true, last = 0;
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(canvas);
  requestAnimationFrame(function tick(t) {
    requestAnimationFrame(tick);
    if (!seen || still.matches || t - last < 33) return;
    last = time = t;
    draw();
  });

  return { draw, spin, setTheme: (name: Theme) => { look = LOOKS[name]; draw(); } };
}
