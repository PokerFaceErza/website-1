// ============ Pixel backgrounds v2: Magnolia (guild), Celestial Spirit World, Tenrou Island ============
// Each scene is painted pixel by pixel into a raster that also stores a depth
// value per pixel. A grading pass then applies the time of day (ambient light,
// tint and atmospheric haze by depth) and adds stepped, dithered light from
// windows, lamps and crystals. The sky is kept on its own layer so clouds and
// birds can drift *behind* the buildings.

const VW = 480, VH = 270;               // internal pixel resolution
const GROUND_TOP = 212, GROUND_BOT = 262;

// ---------- tiny helpers (rect/rng are also used by main.js) ----------
function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const _rgb = new Map();
function rgb(h) { let v = _rgb.get(h); if (!v) { const n = parseInt(h.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; _rgb.set(h, v); } return v; }
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function hexc(c) { return "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Time of day ----------
const TIMES = {
  dawn:  { sky: ["#3a4c9c", "#6a7cc4", "#b494c4", "#f4aea4", "#ffdcb4"], amb: [0.98, 0.9, 0.92], tint: ["#ff9a7a", 0.08], fog: "#eab8bc", fogAmt: 0.7,
           stars: 0.15, lights: 0.5, body: "sunrise", cloud: ["#ffe6d2", "#f4b2aa", "#b47a9c"], charAmb: [1, 0.94, 0.93], birds: "#3a2a4a" },
  day:   { sky: ["#2a64d0", "#3f86e6", "#6aaaf2", "#a6d2fb", "#dcf0ff"], amb: [1, 1, 1], tint: null, fog: "#c6e2fb", fogAmt: 0.62,
           stars: 0, lights: 0, body: "sun", cloud: ["#ffffff", "#e8effc", "#b4c4e6"], charAmb: [1, 1, 1], birds: "#3a3a5a" },
  dusk:  { sky: ["#170f3a", "#3c1f62", "#86336f", "#e05b67", "#ffa35e"], amb: [0.92, 0.74, 0.78], tint: ["#ff6a48", 0.14], fog: "#c9708a", fogAmt: 0.74,
           stars: 0.5, lights: 0.8, body: "sunset", cloud: ["#ffd2a2", "#f08a8a", "#7a3c6e"], charAmb: [1, 0.87, 0.87], birds: "#2a1a3a" },
  night: { sky: ["#02041a", "#071038", "#0f1b52", "#1a2a6a", "#2a3c82"], amb: [0.3, 0.37, 0.66], tint: ["#16206a", 0.08], fog: "#162050", fogAmt: 0.66,
           stars: 1, lights: 1, body: "moon", cloud: ["#5a6aa6", "#323f7a", "#1c2654"], charAmb: [0.68, 0.74, 0.98], birds: null },
};

// colour of a material after grading (for things animated per frame)
function gradeHex(hex, g, z = 0) {
  let c = rgb(hex); const a = g.amb;
  c = [c[0] * a[0], c[1] * a[1], c[2] * a[2]];
  if (g.tint) c = mixc(c, rgb(g.tint[0]), g.tint[1]);
  if (z > 0) c = mixc(c, rgb(g.fog), Math.min(1, z * g.fogAmt));
  return hexc(c);
}

// ---------- raster ----------
let RB = null;
function newRaster(w, h) { return { w, h, d: new Uint8ClampedArray(w * h * 4), z: new Float32Array(w * h), m: new Uint8Array(w * h), cz: 0, layer: 0 }; }
function P(x, y, col) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= RB.w || y >= RB.h) return;
  if (typeof col === "function") { col = col(x, y); if (!col) return; }
  const c = typeof col === "string" ? rgb(col) : col, i = y * RB.w + x, k = i << 2, d = RB.d;
  d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; RB.z[i] = RB.cz; RB.m[i] = RB.layer;
}
function PA(x, y, col, a) {
  x = Math.floor(x); y = Math.floor(y);
  if (a <= 0.004 || x < 0 || y < 0 || x >= RB.w || y >= RB.h) return;
  if (a >= 1) { P(x, y, col); return; }
  const c = typeof col === "string" ? rgb(col) : col, i = y * RB.w + x, k = i << 2, d = RB.d;
  if (!d[k + 3]) { d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = a * 255; RB.z[i] = RB.cz; RB.m[i] = RB.layer; return; }
  d[k] += (c[0] - d[k]) * a; d[k + 1] += (c[1] - d[k + 1]) * a; d[k + 2] += (c[2] - d[k + 2]) * a;
  if (a > 0.5) { RB.z[i] = RB.cz; RB.m[i] = RB.layer; }
}
function R(x, y, w, h, col) {
  x = Math.round(x); y = Math.round(y);
  const x1 = x + Math.round(w), y1 = y + Math.round(h);
  for (let j = y; j < y1; j++) for (let i = x; i < x1; i++) P(i, j, col);
}
function HL(x0, x1, y, col) { for (let x = Math.round(x0); x <= Math.round(x1); x++) P(x, y, col); }
function VL(x, y0, y1, col) { for (let y = Math.round(y0); y <= Math.round(y1); y++) P(x, y, col); }
function disc(cx, cy, r, col) {
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); for (let x = -w; x <= w; x++) P(cx + x, cy + y, col); }
}
function ell(cx, cy, rx, ry, col) {
  for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); for (let x = -w; x <= w; x++) P(cx + x, cy + y, col); }
}
function poly(pts, col) {
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) P(x, y, col);
  }
}
function line(x0, y0, x1, y1, col, a = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; if (a >= 1) P(x, y, col); else PA(x, y, col, a); }
}
function glow(cx, cy, r, col, a, steps = 6) {
  const c = rgb(col);
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const d = Math.hypot(x - cx, y - cy) / r;
    if (d >= 1) continue;
    const k = Math.floor((1 - d) * (1 - d) * steps + bay(x, y)) / steps;
    if (k > 0) PA(x, y, c, k * a);
  }
}
// dithered vertical gradient through colour stops (pixel-art banding)
function vgrad(y0, y1, stops, steps = 6) {
  const cs = stops.map((s) => (typeof s === "string" ? rgb(s) : s)), n = cs.length - 1;
  return (x, y) => {
    const t = clamp((y - y0) / Math.max(1, y1 - y0), 0, 0.9999) * n, i = Math.floor(t), f = t - i;
    return mixc(cs[i], cs[i + 1], Math.min(1, Math.floor(f * steps + bay(x, y)) / steps));
  };
}
// plaster wall with a shaded right side and tiny specks
function plaster(base, shadeCol, xShade) {
  const b = rgb(base), s = rgb(shadeCol), bd = mixc(b, [0, 0, 0], 0.06), sd = mixc(s, [0, 0, 0], 0.06);
  return (x, y) => { const sh = x >= xShade + (bay(x, y) > 0.5 ? 1 : 0); const sp = hash(x, y) < 0.05; return sh ? (sp ? sd : s) : sp ? bd : b; };
}
// tiled roof: courses of 4px with seams, right half in shade
function tiles(yRef, cols, cx, seam = 6) {
  const b = rgb(cols[0]), d = rgb(cols[1]), l = rgb(cols[2]), bs = mixc(b, [0, 0, 0], 0.18), ls = mixc(l, [0, 0, 0], 0.18);
  return (x, y) => {
    const ry = y - yRef, course = Math.floor(ry / 4), py = ry - course * 4;
    const right = cx != null && x > cx + (bay(x, y) - 0.5) * 6;
    if (py === 3) return d;
    if (py === 0) return right ? ls : l;
    if ((((x + (course & 1) * (seam >> 1)) % seam) + seam) % seam === 0) return d;
    return right ? bs : b;
  };
}
// stone blocks with bevels and mortar
function stoneFn(x0, y0, cols, bw = 12, bh = 5) {
  const c = cols.map(rgb);
  return (x, y) => {
    const ry = y - y0, row = Math.floor(ry / bh), py = ry - row * bh;
    const rx = x - x0 + (row & 1) * (bw >> 1), ci = Math.floor(rx / bw), px = rx - ci * bw;
    if (py === bh - 1 || px === bw - 1) return c[3];
    if (py === 0 || px === 0) return c[2];
    if (py === bh - 2 || px === bw - 2) return c[1];
    const t = hash(ci, row);
    return t < 0.22 ? c[1] : t > 0.85 ? c[2] : c[0];
  };
}
// leafy clump lit from the top-left
function clump(cx, cy, r, cols) {
  const c = cols.map(rgb);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d2 = x * x + y * y;
    if (d2 > r * r) continue;
    const d = Math.sqrt(d2) / r, X = cx + x, Y = cy + y;
    if (d > 0.84 && hash(X, Y) < (d - 0.84) * 5) continue;
    const l = -(x * 0.62 + y * 0.78) / r + (hash(X >> 1, Y >> 1) - 0.5) * 0.4 + (bay(X, Y) - 0.5) * 0.3;
    P(X, Y, l > 0.4 ? c[0] : l > -0.08 ? c[1] : l > -0.55 ? c[2] : c[3]);
  }
}

// ---------- sky ----------
function stars(amount, seed, maxY) {
  if (amount <= 0) return;
  const r = rng(seed), n = Math.floor(320 * amount);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * VW), y = Math.floor(r() * maxY), s = r(), b = r();
    const col = s < 0.12 ? "#fff1c8" : s < 0.25 ? "#c4dcff" : s < 0.33 ? "#ffd0ec" : "#ffffff";
    if (s > 0.965) { PA(x, y, col, amount); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PA(x + dx, y + dy, col, 0.45 * amount); }
    else PA(x, y, col, clamp(1.15 - y / maxY, 0.15, 1) * (0.35 + b * 0.65) * amount);
  }
}
function skyBody(T, horizon, pos = {}) {
  const k = T.body;
  if (k === "sun") { glow(400, 46, 64, "#fff8d0", 0.5); disc(400, 46, 12, "#fffbea"); disc(400, 46, 10, "#fff2bc"); }
  if (k === "sunrise") { const [x, y] = pos.sunrise || [92, horizon - 34]; glow(x, y, 96, "#ffcf9a", 0.6); disc(x, y, 17, "#ffeccc"); disc(x, y, 14, "#ffd596"); }
  if (k === "sunset") {
    const [sx, y] = pos.sunset || [392, horizon - 22]; glow(sx, y, 110, "#ff9a6a", 0.6); disc(sx, y, 20, "#ffdcaa"); disc(sx, y, 17, "#ffa86a");
    for (let i = 0; i < 4; i++) for (let j = 0; j <= (i >> 1); j++) { const yy = y + 5 + i * 4 + j; for (let x = sx - 20; x <= sx + 20; x++) if (Math.hypot(x - sx, yy - y) <= 20) P(x, yy, T.sky[3]); }
  }
  if (k === "moon") {
    glow(396, 50, 80, "#7d96ff", 0.4); disc(396, 50, 13, "#f7f2de");
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y <= 169 && (x - 5) * (x - 5) + (y + 3) * (y + 3) > 200) P(396 + x, 50 + y, "#d9d2bc");
    disc(391, 45, 3, "#e4dcc2"); disc(400, 56, 2, "#e4dcc2"); disc(402, 43, 1, "#e4dcc2"); disc(389, 55, 1, "#e4dcc2");
  }
}
function cloud(cx, cy, w, seed, cols) {
  const r = rng(seed), n = 4 + Math.floor(w / 14), bl = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), bump = Math.sin(t * Math.PI);
    bl.push([(t - 0.5) * w * 0.82, -bump * w * 0.09 - r() * 3, 3 + bump * w * 0.15 + r() * 3]);
  }
  const inside = (x, y) => { if (y > 3) return false; for (const b of bl) if ((x - b[0]) ** 2 + (y - b[1]) ** 2 <= b[2] * b[2]) return true; return false; };
  const hw = Math.ceil(w / 2 + 10), top = -Math.ceil(w * 0.3 + 10);
  for (let y = top; y <= 3; y++) for (let x = -hw; x <= hw; x++) {
    if (!inside(x, y)) continue;
    const o = bay(x, y) > 0.5 ? 1 : 0;
    let col = cols[1];
    if (!inside(x - 1, y - 2 - o)) col = cols[0];
    else if (y >= 2 - o || !inside(x + 1, y + 3 + o)) col = cols[2];
    P(cx + x, cy + y, col);
  }
}
function cloudSprite(w, seed, cols) {
  const prev = RB, H = Math.ceil(w * 0.3 + 18), W = w + 24;
  RB = newRaster(W, H); RB.cz = -1;
  cloud(W >> 1, H - 4, w, seed, cols);
  const cv = makeCanvas(W, H);
  cv.getContext("2d").putImageData(new ImageData(RB.d, W, H), 0, 0);
  RB = prev;
  return cv;
}
function paintSky(env, horizon, seed, pos) {
  RB.cz = -1; RB.layer = 0;
  R(0, 0, VW, VH, vgrad(0, horizon, env.T.sky, 7));
  stars(env.T.stars, seed, horizon - 30);
  skyBody(env.T, horizon, pos);
}
function endSky(env) { env.skyData = new Uint8ClampedArray(RB.d); RB.layer = 1; }
function ridge(base, waves, seed, fill, x0 = 0, x1 = VW, bottom = VH) {
  const r = rng(seed), ph = waves.map(() => r() * 100), top = [];
  for (let x = x0; x < x1; x++) {
    let h = base;
    waves.forEach(([a, p], i) => (h -= Math.sin(x / p + ph[i]) * a));
    top[x] = Math.round(h);
    for (let y = top[x]; y < bottom; y++) P(x, y, fill(x, y, y - top[x]));
  }
  return top;
}

// ---------- props ----------
function win(env, x, y, w, h, o = {}) {
  const lit = o.lit != null ? o.lit : env.lk > 0 && hash(x * 3, y * 7) < 0.3 + env.lk * 0.55;
  const fr = o.frame || "#4a2e22";
  R(x - 1, y - 1, w + 2, h + 2, fr);
  if (lit) {
    const cz = RB.cz; RB.cz = -1;
    R(x, y, w, h, vgrad(y, y + h, o.glass || ["#fff3c0", "#ffcc6a", "#ff9d3c"], 3));
    RB.cz = cz;
    env.lights.push({ x: x + w / 2, y: y + h / 2, r: Math.max(w, h) * 1.6 + 5, col: o.lightCol || "#ffa646", a: 0.3 });
  } else {
    R(x, y, w, h, (gx, gy) => ((gx - x + (gy - y)) % 7 < 2 && gy > y ? "#7f9fd0" : gy === y ? "#24305a" : "#33406c"));
  }
  if (w >= 6) VL(x + (w >> 1), y, y + h - 1, fr);
  if (h >= 9) HL(x, x + w - 1, y + Math.round(h * 0.42), fr);
  if (o.arch) { P(x, y, fr); P(x + w - 1, y, fr); if (w > 6) { P(x + 1, y, fr); P(x + w - 2, y, fr); P(x, y + 1, fr); P(x + w - 1, y + 1, fr); } }
  if (o.sill) R(x - 2, y + h + 1, w + 4, 1, o.sill);
  if (o.box) {
    R(x - 1, y + h + 2, w + 2, 2, "#6b4428");
    for (let i = -1; i <= w; i++) P(x + i, y + h + 1, ["#ff6fa0", "#4fa84a", "#ffd34a", "#4fa84a"][(i + 4) % 4]);
  }
}
function lamp(env, x, gy) {
  const IR = "#2e2a3a", IL = "#5a5470";
  R(x - 4, gy - 4, 9, 4, IR); R(x - 3, gy - 6, 7, 2, IR); P(x - 3, gy - 4, IL);
  R(x - 1, gy - 44, 3, 38, IR); VL(x - 1, gy - 44, gy - 7, IL);
  R(x - 2, gy - 24, 5, 2, IR); R(x - 2, gy - 45, 5, 1, IR);
  poly([[x - 6, gy - 55], [x, gy - 61], [x + 6, gy - 55]], IR); P(x, gy - 62, "#d8b04a");
  R(x - 5, gy - 56, 11, 2, IR); R(x - 4, gy - 54, 9, 9, IR);
  const on = env.lk > 0, cz = RB.cz;
  if (on) RB.cz = -1;
  R(x - 3, gy - 53, 7, 7, on ? vgrad(gy - 53, gy - 46, ["#fff8d8", "#ffc45a"], 3) : "#c9dbe8");
  RB.cz = cz;
  VL(x, gy - 53, gy - 47, IR);
  if (on) { env.lights.push({ x, y: gy - 50, r: 40, col: "#ffb45a", a: 0.5 }); env.lights.push({ x, y: gy + 2, r: 34, sy: 3.2, col: "#ff9e48", a: 0.32 }); }
}
function bunting(env, x0, y0, x1, y1, sag) {
  const cols = ["#ff5a5a", "#ffd34a", "#4aa8ff", "#5ad07a", "#ff8fd0"], n = Math.round(Math.abs(x1 - x0));
  let fi = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag;
    P(x, y, "#3a2e2a");
    if (i % 8 === 3) { const c = cols[fi++ % cols.length]; for (let k = 0; k < 4; k++) HL(x - 2 + k / 2, x + 2 - k / 2, y + 1 + k, c); }
    if (env.lk > 0 && i % 8 === 7) { const cz = RB.cz; RB.cz = -1; P(x, y + 1, "#fff2b8"); RB.cz = cz; env.lights.push({ x, y: y + 1, r: 7, col: "#ffcf7a", a: 0.5 }); }
  }
}
const EMBLEM = ["...#...", "..##...", ".###...", "####.#.", ".#####.", "..####.", "...#.##"];
function emblem(x, y, col) { EMBLEM.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && P(x + i, y + j, col))); }
function banner(x, y, w, h) {
  R(x - 2, y - 1, w + 4, 2, "#5a3a22");
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (j > h - 4 && Math.abs(i - (w - 1) / 2) < j - (h - 4)) continue;
    P(x + i, y + 1 + j, i === 0 ? "#ffb066" : i === w - 1 ? "#c9561a" : j % 9 === 0 ? "#f07a22" : "#ff8a2b");
  }
  emblem(x + Math.round((w - 7) / 2), y + 5, "#fff4e0");
}
function door(x, y, w, h, opts = {}) {
  const r = w / 2, cx = x + r - 0.5, cyA = y + r;
  const inside = (gx, gy, rr) => (gy >= cyA ? gx >= x - (rr - r) && gx < x + w + (rr - r) : (gx - cx) ** 2 + (gy - cyA) ** 2 <= rr * rr);
  for (let gy = y - 3; gy < y + h; gy++) for (let gx = x - 3; gx < x + w + 3; gx++) {
    if (inside(gx, gy, r)) {
      const pi = Math.floor((gx - x) / 4), edge = (gx - x) % 4 === 3;
      let col = edge ? "#4a2412" : pi % 2 ? "#7a4526" : "#6c3c20";
      if (Math.abs(gx - cx) < 0.6) col = "#3a1a0c";
      if (gy === y + Math.round(r) + 4 || gy === y + h - 8) col = "#3a3448";
      P(gx, gy, col);
    } else if (inside(gx, gy, r + 3)) P(gx, gy, opts.frame ? opts.frame(gx, gy) : "#c8c1d6");
  }
  P(cx - 2.5, y + h * 0.62, "#ffd86a"); P(cx + 2.5, y + h * 0.62, "#ffd86a");
}
function wallLantern(env, x, y) {
  const IR = "#2e2a3a";
  R(x - 1, y - 7, 3, 2, IR); R(x - 3, y - 5, 7, 2, IR); R(x - 2, y - 3, 5, 8, IR); R(x - 1, y + 5, 3, 1, IR);
  const on = env.lk > 0, cz = RB.cz;
  if (on) RB.cz = -1;
  R(x - 1, y - 2, 3, 6, on ? "#ffd27a" : "#c9dbe8");
  RB.cz = cz;
  if (on) env.lights.push({ x, y: y + 1, r: 26, col: "#ffad52", a: 0.45 });
}
function house(env, x, gy, w, h, o) {
  const top = gy - h, BM = o.beam || "#6a4028";
  R(x, top, w, h, plaster(o.wall, o.shade, x + w - Math.max(3, Math.round(w * 0.24))));
  if (o.timber !== false) {
    R(x, top, w, 2, BM); R(x, gy - 2, w, 2, BM); R(x, top, 2, h, BM); R(x + w - 2, top, 2, h, BM);
  }
  const floors = Math.max(1, Math.round(h / 22)), fh = h / floors;
  for (let f = 0; f < floors; f++) {
    if (f > 0 && o.timber !== false) R(x, Math.round(top + f * fh), w, 2, BM);
    const wh = Math.min(10, Math.round(fh * 0.42)), wy = Math.round(top + f * fh + (fh - wh) * 0.42);
    const n = Math.max(1, Math.floor((w - 4) / 11));
    for (let k = 0; k < n; k++) {
      const wx = Math.round(x + (w - n * 11 + 5) / 2 + k * 11);
      if (o.door && f === floors - 1 && k === Math.floor(n / 2)) continue;
      win(env, wx, wy, 6, wh, { sill: "#d8ccb8", box: f < floors - 1 && hash(wx, wy) < 0.6 });
    }
  }
  if (o.door) { const dx = Math.round(x + w / 2 - 4); R(dx - 1, gy - 16, 10, 16, BM); R(dx, gy - 15, 8, 15, "#7a4526"); VL(dx + 4, gy - 15, gy - 1, "#5a3018"); P(dx + 6, gy - 8, "#ffd86a"); }
  let ctop;
  if (o.gable) {
    const peak = top - Math.round(w * 0.5);
    poly([[x - 3, top + 2], [x + w / 2, peak], [x + w + 3, top + 2]], tiles(peak, o.roof, x + w / 2));
    ctop = top - Math.round(w * 0.3);
  } else {
    const rh = o.roofH || 12;
    poly([[x - 3, top + 2], [x + 5, top - rh], [x + w - 5, top - rh], [x + w + 3, top + 2]], tiles(top - rh, o.roof, x + w * 0.62));
    ctop = top - rh;
  }
  HL(x - 3, x + w + 2, top + 2, "#3a1e14");
  if (o.chimney) {
    const chx = x + Math.round(w * 0.72) - 3;
    R(chx, ctop - 8, 6, 12, (gx) => (gx >= chx + 4 ? "#7a4434" : "#a0604a")); R(chx - 1, ctop - 10, 8, 2, "#5a3428");
    env.smoke.push([chx + 3, ctop - 11]);
  }
}
function barrel(x, gy) {
  for (let y = gy - 10; y < gy; y++) { const w = y === gy - 10 || y === gy - 1 ? 3 : 4; for (let i = -w; i <= w; i++) P(x + i, y, i > 1 ? "#6a3e22" : i < -2 ? "#b07a46" : "#8a5530"); }
  HL(x - 4, x + 4, gy - 8, "#3a3448"); HL(x - 4, x + 4, gy - 3, "#3a3448"); HL(x - 3, x + 3, gy - 10, "#c08a56");
}
function crate(x, gy, s) {
  R(x, gy - s, s, s, "#a8743e"); R(x, gy - s, s, 1, "#c89458"); R(x + s - 1, gy - s, 1, s, "#7a4e26"); R(x, gy - 1, s, 1, "#6a4020");
  line(x + 1, gy - 2, x + s - 2, gy - s + 1, "#7a4e26");
}

// =====================================================================
// MAGNOLIA — the guild hall
// =====================================================================
function cathedral(env) {
  RB.cz = 0.42;
  const SW = "#ddd6ea", SS = "#b3aac8", SL = "#f3eff9", SD = "#8f86aa";
  const SLATE = ["#5a6296", "#3a4070", "#7a86bc"];
  R(46, 126, 46, 86, plaster(SW, SS, 80));
  poly([[44, 127], [68, 92], [94, 127]], plaster(SW, SS, 80));
  line(42, 127, 68, 89, SLATE[2]); line(43, 127, 68, 90, SLATE[0]); line(68, 89, 95, 127, SLATE[1]); line(68, 90, 94, 127, SLATE[1]);
  for (const tx of [26, 88]) {
    R(tx, 64, 22, 148, plaster(SW, SS, tx + 15));
    VL(tx, 64, 211, SL); for (const ly of [96, 132, 168]) { HL(tx - 1, tx + 22, ly, SD); HL(tx - 1, tx + 22, ly - 1, SL); }
    for (const wy of [76, 106, 142]) win(env, tx + 8, wy, 6, 16, { arch: true, frame: "#5a5478", glass: ["#d9b8ff", "#9a7aff", "#6a5ad8"], lightCol: "#b48cff" });
    poly([[tx - 3, 65], [tx + 11, 14], [tx + 25, 65]], tiles(14, SLATE, tx + 11, 5));
    HL(tx - 3, tx + 24, 65, "#2a2850");
    VL(tx + 11, 6, 13, "#e8c45a"); HL(tx + 9, tx + 13, 9, "#e8c45a");
    for (const [gx, gy] of [[tx - 2, 62], [tx + 24, 62]]) { VL(gx, gy - 6, gy, SS); P(gx, gy - 7, "#e8c45a"); }
  }
  // rose window
  disc(68, 110, 12, "#5a5478"); disc(68, 110, 10, SL);
  const on = env.lk > 0, cols = ["#ff5a7a", "#5a9aff", "#ffd34a", "#5ad0a0", "#b07aff", "#ff8a3a"];
  const cz = RB.cz; RB.cz = on ? -1 : cz;
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
    const d = Math.hypot(x, y); if (d > 9) continue;
    const ang = ((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * 12, a = Math.floor(ang) % 12;
    let c = d < 2.5 ? "#fff2b0" : Math.abs(ang - Math.round(ang)) < 0.12 ? "#5a5478" : cols[a % 6];
    if (Math.abs(d - 6) < 0.5) c = "#5a5478";
    P(68 + x, 110 + y, on ? c : hexc(mixc(rgb(c), [40, 40, 80], 0.45)));
  }
  RB.cz = cz;
  if (on) env.lights.push({ x: 68, y: 110, r: 30, col: "#c08aff", a: 0.35 });
  door(60, 180, 16, 32, { frame: () => SL });
  R(56, 210, 24, 2, SD);
}

function townSilhouette(env) {
  RB.cz = 0.6;
  const r = rng(31), C = "#7d6f9a", CL = "#9a8cb8";
  let x = -4;
  while (x < VW) {
    const w = 14 + Math.floor(r() * 18), h = 22 + Math.floor(r() * 26), top = 200 - h;
    R(x, top, w, 212 - top, C);
    if (r() < 0.6) poly([[x - 1, top + 1], [x + w / 2, top - w * 0.45], [x + w + 1, top + 1]], CL);
    else { R(x - 1, top - 3, w + 2, 4, CL); if (r() < 0.5) R(x + w - 5, top - 9, 3, 6, C); }
    for (let k = 0; k < 3; k++) {
      const wx = x + 3 + Math.floor(r() * (w - 6)), wy = top + 5 + Math.floor(r() * (h - 10));
      if (env.lk > 0 && r() < 0.6) { const cz = RB.cz; RB.cz = -1; P(wx, wy, "#ffd27a"); P(wx, wy + 1, "#ffb84a"); RB.cz = cz; } else P(wx, wy, "#5a4e78");
    }
    x += w - 1;
  }
}

function guildHall(env) {
  const ST = ["#a7a0b8", "#857e98", "#c9c2d8", "#5e587a"];
  const WA = "#f4e1b8", WAS = "#d9bf90", BM = "#7a4a2c";
  const RF = ["#e0623a", "#9e3a22", "#f78c5c"], RFU = "#4e1c10";
  RB.cz = 0.07;
  // --- tower + spire
  R(222, 48, 36, 42, plaster(WA, WAS, 250)); R(222, 48, 2, 42, BM); R(256, 48, 2, 42, BM);
  poly([[213, 50], [240, 6], [267, 50]], tiles(6, RF, 240, 5));
  HL(212, 268, 50, RFU); HL(213, 267, 51, "#a0552e");
  VL(240, 0, 7, "#5a3a22"); P(240, 6, "#ffd86a");
  env.flag = { x: 241, y: 0 };
  disc(240, 68, 11, BM); disc(240, 68, 9, "#c9a46a");
  {
    const on = env.lk > 0, cz = RB.cz; if (on) RB.cz = -1;
    disc(240, 68, 7, on ? "#ffd27a" : "#33406c");
    emblem(237, 65, on ? "#ff8a2b" : "#ffb060");
    RB.cz = cz;
    if (on) env.lights.push({ x: 240, y: 68, r: 24, col: "#ffa646", a: 0.4 });
  }
  // --- second floor
  R(178, 96, 124, 34, plaster(WA, WAS, 286));
  R(178, 96, 124, 2, BM); for (const bx of [178, 208, 238, 270, 300]) R(bx, 96, 2, 34, BM);
  for (const wx of [189, 220, 251, 281]) win(env, wx, 104, 10, 16, { arch: true, sill: "#c9b48a" });
  // --- roof 2 + chimney
  poly([[166, 99], [198, 74], [282, 74], [314, 99]], tiles(74, RF, 262));
  HL(166, 313, 99, RFU); HL(170, 309, 100, "#b48a5c");
  R(286, 64, 7, 18, (gx) => (gx >= 291 ? "#7a4434" : "#a0604a")); R(285, 62, 9, 2, "#5a3428");
  env.smoke.push([289, 60]);
  // --- first floor
  R(150, 146, 180, 54, plaster(WA, WAS, 304));
  R(150, 146, 180, 2, BM); R(150, 196, 180, 2, BM);
  for (const bx of [150, 178, 206, 272, 300, 328]) R(bx, 146, 2, 52, BM);
  for (const [a, b] of [[152, 176], [302, 326]]) { line(a, 151, b, 164, BM); line(b, 151, a, 164, BM); }
  for (const wx of [158, 186, 280, 308]) win(env, wx, 168, 12, 22, { arch: true, box: true });
  // --- roof 1
  poly([[138, 149], [176, 124], [304, 124], [342, 149]], tiles(124, RF, 290));
  HL(138, 341, 149, RFU); HL(140, 339, 150, "#9a6a40");
  // sign board (the text is drawn on top in HD)
  R(197, 151, 86, 14, "#d8b04a"); R(198, 152, 84, 12, "#7a1f2b"); R(198, 152, 84, 1, "#9a3040"); R(198, 163, 84, 1, "#4f121b");
  for (const [gx, gy] of [[199, 153], [280, 153], [199, 162], [280, 162]]) P(gx, gy, "#ffd86a");
  // --- turrets with banners
  for (const tx of [130, 328]) {
    R(tx, 114, 22, 86, plaster(WA, WAS, tx + 15)); R(tx, 114, 2, 86, BM); R(tx + 20, 114, 2, 86, BM);
    poly([[tx - 4, 117], [tx + 11, 78], [tx + 26, 117]], tiles(78, RF, tx + 11, 5));
    HL(tx - 4, tx + 25, 117, RFU);
    VL(tx + 11, 70, 78, "#5a3a22"); P(tx + 11, 69, "#ffd86a");
    for (let i = 0; i < 6; i++) VL(tx + 12 + i, 71 + (i >> 1), 74 - (i >> 1), "#ff8a2b");
    win(env, tx + 7, 124, 8, 12, { arch: true });
    banner(tx + 6, 143, 10, 20);
    win(env, tx + 7, 172, 8, 14, { arch: true, sill: "#c9b48a" });
  }
  // --- foundation + door + steps
  R(128, 198, 224, 14, stoneFn(128, 198, ST));
  door(224, 168, 32, 38, { frame: (gx, gy) => (gy % 4 === 0 ? ST[3] : ST[2]) });
  R(218, 204, 44, 3, ST[2]); R(218, 207, 44, 1, ST[1]); R(212, 208, 56, 3, ST[2]); R(212, 211, 56, 1, ST[1]);
  wallLantern(env, 214, 180); wallLantern(env, 266, 180);
  // bushes with flowers by the steps
  const G = ["#8fd468", "#4fa84a", "#2f7a3a", "#1f5a30"];
  for (const bx of [200, 280]) {
    clump(bx, 204, 7, G); clump(bx + (bx < 240 ? -7 : 7), 206, 5, G);
    for (let i = 0; i < 6; i++) P(bx - 5 + hash(bx, i) * 10, 199 + hash(i, bx) * 8, i % 2 ? "#ff6fa0" : "#fff2a0");
  }
}

function sakura(env, x, gy) {
  RB.cz = 0.05;
  const BK = ["#8a5a4a", "#6a4036", "#4a2a26"];
  for (let y = 120; y < gy; y++) {
    const t = (y - 120) / (gy - 120), w = 3 + t * 3 + (y > gy - 6 ? y - gy + 6 : 0), cx = x + Math.sin(t * 2.4) * 6;
    for (let i = -w; i <= w; i++) P(cx + i, y, i < -w + 2 ? BK[0] : i > w - 3 ? BK[2] : BK[1]);
  }
  for (const [x1, y1] of [[x - 26, 112], [x + 22, 104], [x - 8, 96]]) { line(x, 136, x1, y1, BK[1]); line(x + 1, 136, x1 + 1, y1, BK[2]); }
  const PK = ["#ffe0ec", "#ffb8d2", "#f08ab4", "#c8628e"];
  [[x - 34, 122, 14], [x + 30, 118, 15], [x - 12, 108, 18], [x + 12, 100, 18], [x - 30, 98, 14], [x + 34, 96, 13], [x - 2, 86, 17], [x - 20, 82, 12], [x + 22, 80, 12], [x + 2, 120, 14]]
    .forEach(([cx, cy, r]) => clump(cx, cy, r, PK));
}

function plaza() {
  RB.cz = 0;
  const C = [["#c9b89a", "#a8977a", "#dccbb0", "#8a7a62"], ["#e2d2b0", "#c4b494", "#f2e4c8", "#a0906e"]];
  let y = 212, row = 0;
  while (y < VH) {
    const t = (y - 212) / (VH - 212), hgt = Math.round(3 + t * 6), sw = Math.round(hgt * 2.3 + 2), off = (row % 2) * (sw >> 1);
    for (let x = -off; x < VW; x += sw) {
      const mx = x + sw / 2, half = 28 + (y - 212) * 1.1, pal = Math.abs(mx - 240) < half ? C[1] : C[0], tone = hash(x + row * 31, row);
      const base = tone < 0.2 ? pal[1] : tone > 0.85 ? pal[2] : pal[0];
      for (let yy = y; yy < y + hgt; yy++) for (let xx = x; xx < x + sw; xx++) {
        const edge = xx === x + sw - 1 || yy === y + hgt - 1;
        P(xx, yy, edge ? pal[3] : yy === y ? pal[2] : yy === y + hgt - 2 || xx === x + sw - 2 ? pal[1] : base);
      }
    }
    y += hgt; row++;
  }
  R(0, 212, VW, 2, "#8a7a62"); R(0, 212, VW, 1, "#b0a084");
}

// =====================================================================
// CELESTIAL SPIRIT WORLD
// =====================================================================
const SPIRIT = {
  dawn:  { sky: ["#140a3a", "#3a1a6a", "#8a3a8a", "#e07aa8", "#ffc4c4"], neb: ["#ff7ab8", "#ffd27a", "#9a7aff"], floor: ["#4a2c80", "#2a184e"], line: "#ffb8e0", fog: "#b0609a", planet: ["#4a2a6a", "#8a4a8a", "#e08aa8", "#ffd0c8"] },
  day:   { sky: ["#1a1a6a", "#3a3aa8", "#6a5ad8", "#a88af0", "#e0c8ff"], neb: ["#9ad0ff", "#ff9ad8", "#c0a0ff"], floor: ["#5a48aa", "#34287a"], line: "#e8dcff", fog: "#8a7ad8", planet: ["#3a3a8a", "#5a7ad8", "#9ac0ff", "#e0f0ff"] },
  dusk:  { sky: ["#0e0630", "#2e0f5a", "#6a1a7a", "#c0407a", "#ff8a7a"], neb: ["#ff5a9a", "#ffa05a", "#8a5aff"], floor: ["#40206a", "#220e44"], line: "#ff9ad0", fog: "#9a3a7a", planet: ["#3a1a4a", "#8a2a5a", "#e05a6a", "#ffb08a"] },
  night: { sky: ["#02010e", "#090524", "#160a40", "#26105a", "#3a1670"], neb: ["#6a3aff", "#ff4ab8", "#3ad0ff"], floor: ["#22145a", "#0e0828"], line: "#9f8cff", fog: "#2a1460", planet: ["#1a1a4a", "#3a3a8a", "#6a7ad8", "#c0d0ff"] },
};
function nebula(cx, cy, r, col, a, seed) {
  const c = rgb(col), rr = rng(seed), p1 = rr() * 10, p2 = rr() * 10;
  for (let y = Math.floor(cy - r * 0.6); y <= cy + r * 0.6; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const dx = (x - cx) / r, dy = (y - cy) / (r * 0.6), d = Math.sqrt(dx * dx + dy * dy);
    if (d >= 1) continue;
    const n = 0.55 + 0.25 * Math.sin(x * 0.045 + p1 + Math.sin(y * 0.06 + p2) * 1.6) + 0.2 * Math.sin(y * 0.09 - x * 0.03 + p2);
    const k = Math.floor((1 - d) * n * 6 + bay(x, y)) / 6;
    if (k > 0) PA(x, y, c, k * a);
  }
}
function galaxy(col, seed) {
  const ax = -20, ay = 190, bx = 500, by = 30, L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, c = rgb(col), r = rng(seed);
  for (let y = 0; y < 210; y++) for (let x = 0; x < VW; x++) {
    const d = Math.abs((x - ax) * nx + (y - ay) * ny);
    if (d > 44) continue;
    const k = Math.exp(-((d / 19) ** 2)) * (0.7 + 0.3 * Math.sin(x * 0.05 + y * 0.03)), q = Math.floor(k * 5 + bay(x, y)) / 5;
    if (q > 0) PA(x, y, c, q * 0.22);
  }
  for (let i = 0; i < 520; i++) {
    const t = r(), off = (r() + r() + r() - 1.5) * 26;
    PA(ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off, "#ffffff", 0.25 + r() * 0.65);
  }
}
function planet(cx, cy, r, cols, ringCols) {
  const ring = (front) => {
    for (let a = 0; a < Math.PI * 2; a += 0.003) {
      const s = Math.sin(a);
      if (front ? s < 0 : s >= 0) continue;
      ringCols.forEach((rc, w) => {
        const k = 1.55 + w * 0.12, x = Math.cos(a) * r * k, y = s * r * k * 0.24, rot = -0.3;
        P(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot), rc);
      });
    }
  };
  ring(false);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const nx = x / r, ny = y / r, q = 1 - nx * nx - ny * ny;
    if (q < 0) continue;
    const l = -0.62 * nx - 0.5 * ny + 0.6 * Math.sqrt(q) + (bay(cx + x, cy + y) - 0.5) * 0.2;
    let i = l > 0.85 ? 3 : l > 0.45 ? 2 : l > 0.05 ? 1 : 0;
    if (Math.sin((ny + nx * 0.3) * 10) > 0.6 && i > 0 && i < 3) i--;
    P(cx + x, cy + y, cols[i]);
  }
  ring(true);
}
function constellation(pts, col) {
  for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; line(x1, y1, x2, y2, col, 0.35); }
  pts.forEach(([x, y]) => { P(x, y, "#fff6d8"); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) PA(x + dx, y + dy, "#fff6d8", 0.6); });
}
// floating island: crystal meadow on top, rocky underside with glowing veins
function floatIsland(env, cx, top, w, depth, seed, crystals = true) {
  const r = rng(seed), hw = w / 2, ROCK = ["#7a68c8", "#5a48a2", "#3c2e78", "#261c52"], VEIN = "#7ff0ff";
  const bottom = [];
  for (let x = Math.round(cx - hw); x <= cx + hw; x++) {
    const u = Math.abs(x - cx) / hw, b = top + 4 + Math.pow(1 - u, 0.75) * depth * (0.75 + 0.25 * Math.sin(x * 0.7 + seed)) + (hash(x, seed) - 0.5) * 3;
    bottom[x] = b;
    for (let y = top + 2; y < b; y++) {
      const v = (y - top) / depth + ((x - cx) / hw) * 0.5 + (bay(x, y) - 0.5) * 0.3;
      P(x, y, ROCK[clamp(Math.floor(v * 3.2), 0, 3)]);
    }
  }
  for (let k = 0; k < w / 10; k++) {
    const x = Math.round(cx - hw * 0.7 + r() * hw * 1.4), y0 = top + 5 + r() * 4, len = 4 + r() * depth * 0.45;
    const cz = RB.cz; RB.cz = -1;
    for (let i = 0; i < len && y0 + i < (bottom[x] || 0) - 1; i++) PA(x + Math.round(Math.sin(i * 0.5 + k) * 1.2), y0 + i, VEIN, 0.75);
    RB.cz = cz;
  }
  for (let x = Math.round(cx - hw); x <= cx + hw; x++) {
    const lift = Math.abs(x - cx) / hw > 0.85 ? 1 : 0;
    P(x, top + lift, "#efe4ff"); P(x, top + 1 + lift, "#c8b8ff"); P(x, top + 2 + lift, "#9a88f0"); P(x, top + 3, "#6a58c8");
  }
  if (crystals) for (let k = 0; k < Math.max(2, w / 22); k++) crystal(env, Math.round(cx - hw * 0.6 + r() * hw * 1.2), top + 1, 3 + Math.round(r() * 3), 8 + Math.round(r() * 12));
  return bottom;
}
function crystal(env, x, base, w, h) {
  const CR = ["#e6ffff", "#9ff0ff", "#4ac0e8", "#2a7ab8"];
  for (let y = 0; y < h; y++) {
    const hw = Math.max(0, Math.round(w * Math.min(1, (y / h) * 2.2)));
    for (let i = -hw; i <= hw; i++) P(x + i, base - h + y, i < -hw / 3 ? CR[1] : i > hw / 3 ? CR[3] : y < 3 ? CR[0] : CR[2]);
  }
  env.lights.push({ x, y: base - h * 0.6, r: h + 6, col: "#5ae0ff", a: 0.22 });
}
function obelisk(env, x, top, base, w) {
  const CR = ["#f0ffff", "#a8f2ff", "#5ac8ee", "#2e80c0", "#1e4a8a"];
  for (let y = top; y < base; y++) {
    const hw = y < top + 14 ? Math.round((w * (y - top)) / 14) : w;
    for (let i = -hw; i <= hw; i++) {
      const u = i / Math.max(1, w);
      let k = u < -0.45 ? 1 : u < 0.1 ? 2 : u < 0.6 ? 3 : 4;
      if (y < top + 14 && u < -0.1) k = Math.max(0, k - 1);
      if ((y + Math.round(i * 0.5)) % 23 === 0) k = Math.max(0, k - 1);
      P(x + i, y, CR[k]);
    }
  }
  const cz = RB.cz; RB.cz = -1; glow(x, top + 2, 12, "#c8f6ff", 0.6); RB.cz = cz;
  env.lights.push({ x, y: top + 20, r: 40, col: "#5ad8ff", a: 0.32 });
}
function palace(env) {
  RB.cz = 0.34;
  const WL = "#f2ecff", WS = "#c2b4ee", WD = "#9a88d8", GOLD = "#ffd86a";
  const CRY = ["#e6ffff", "#9ff0ff", "#5ac8ee", "#2e80c0"];
  const GL = ["#e6ffff", "#7fe0ff", "#4aa0e8"];
  const spire = (x, base, top, w) => {
    for (let y = top; y < base; y++) {
      const hw = Math.max(0, Math.round(((y - top) / (base - top)) * w));
      for (let i = -hw; i <= hw; i++) P(x + i, y, i < 0 ? CRY[1] : i === 0 ? CRY[0] : i < hw ? CRY[2] : CRY[3]);
    }
    P(x, top - 1, "#ffffff");
  };
  for (const [tx, tw, tt] of [[186, 8, 116], [286, 8, 116], [194, 12, 84], [274, 12, 84]]) {
    R(tx, tt, tw, 150 - tt, (gx) => (gx >= tx + tw - 3 ? WS : WL));
    R(tx - 1, tt, tw + 2, 2, GOLD);
    spire(Math.round(tx + tw / 2 - 0.5), tt, tt - (tw > 8 ? 30 : 18), tw / 2 + 1);
    if (tw > 8) for (const wy of [tt + 10, tt + 30]) win(env, tx + 3, wy, 6, 10, { arch: true, frame: WD, glass: GL, lightCol: "#5ad8ff", lit: true });
  }
  R(206, 112, 68, 38, (gx) => (gx >= 262 ? WS : WL));
  for (let cx = 208; cx < 274; cx += 8) { VL(cx, 114, 149, "#ffffff"); VL(cx + 1, 114, 149, WS); }
  R(204, 110, 72, 3, GOLD); R(204, 148, 72, 2, WD);
  for (const wx of [212, 254]) win(env, wx, 122, 8, 16, { arch: true, frame: WD, glass: GL, lightCol: "#5ad8ff", lit: true });
  door(232, 124, 16, 26, { frame: () => GOLD });
  { const cz = RB.cz; RB.cz = -1; R(234, 133, 12, 17, vgrad(133, 150, ["#fff6d0", "#ffd86a", "#ffaa4a"], 3)); RB.cz = cz; env.lights.push({ x: 240, y: 140, r: 30, col: "#ffcf6a", a: 0.4 }); }
  for (let y = 0; y <= 16; y++) {
    const hw = Math.round(28 * Math.sqrt(1 - (y / 16) ** 2));
    for (let i = -hw; i <= hw; i++) { const l = (-i / 28) * 0.7 - (y / 16) * 0.2 + (bay(240 + i, 110 - y) - 0.5) * 0.25; P(240 + i, 110 - y, l > 0.25 ? CRY[0] : l > -0.15 ? CRY[1] : l > -0.5 ? CRY[2] : CRY[3]); }
  }
  spire(240, 96, 36, 6);
  { const cz = RB.cz; RB.cz = -1; glow(240, 35, 16, "#ffffff", 0.6); RB.cz = cz; }
  env.lights.push({ x: 240, y: 70, r: 50, col: "#9ad8ff", a: 0.2 });
}
function spiritFloor(env, SP) {
  const VPX = 240, VPY = 120, Y0 = 206, STEP = 0.55, CW = 10, f0 = rgb(SP.floor[0]), f1 = rgb(SP.floor[1]);
  for (let y = Y0; y < VH; y++) {
    const dz = y - VPY + 0.5, zz = 900 / dz, t = (y - Y0) / (VH - Y0);
    RB.cz = 0.25 * (1 - t);
    for (let x = 0; x < VW; x++) {
      const xx = ((x - VPX) / dz) * 60, cell = (Math.floor(zz / STEP) + Math.floor(xx / CW)) & 1;
      const base = mixc(f0, f1, Math.min(1, Math.floor(t * 5 + bay(x, y)) / 5));
      P(x, y, cell ? mixc(base, [255, 255, 255], 0.06) : base);
    }
  }
  const cz = RB.cz; RB.cz = -1;
  const lc = rgb(SP.line);
  for (let k = Math.ceil(900 / (VH - VPY) / STEP); k * STEP <= 900 / (Y0 - VPY); k++) {
    const y = Math.round(VPY + 900 / (k * STEP));
    if (y > Y0 && y < VH) for (let x = 0; x < VW; x++) PA(x, y, lc, 0.18 + ((y - Y0) / (VH - Y0)) * 0.2);
  }
  for (let X = -50; X <= 50; X++) {
    const xb = VPX + (X * CW * (VH - VPY)) / 60, xt = VPX + (X * CW * (Y0 - VPY)) / 60;
    line(xt, Y0, xb, VH, lc, 0.22);
  }
  HL(0, VW - 1, Y0, SP.line); for (let x = 0; x < VW; x++) PA(x, Y0 + 1, lc, 0.5);
  // magic circle
  const MC = "#ffd86a", cx = 240, cy = 238;
  for (const [rx, ry, a] of [[96, 19, 0.75], [90, 17.5, 0.5], [70, 13.5, 0.55]]) for (let t = 0; t < Math.PI * 2; t += 0.006) PA(cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, MC, a);
  for (let k = 0; k < 6; k++) {
    const a1 = (k / 6) * Math.PI * 2, a2 = ((k + 2) / 6) * Math.PI * 2;
    line(cx + Math.cos(a1) * 88, cy + Math.sin(a1) * 17, cx + Math.cos(a2) * 88, cy + Math.sin(a2) * 17, MC, 0.4);
  }
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; PA(cx + Math.cos(a) * 93, cy + Math.sin(a) * 18.2, "#fff6c8", 0.9); }
  RB.cz = cz;
  env.lights.push({ x: cx, y: cy, r: 100, sy: 4.5, col: "#ffc85a", a: 0.25 });
}

// =====================================================================
// TENROU ISLAND
// =====================================================================
function tenrouTree() {
  const cx = 240, hw = (y) => 21 + Math.max(0, y - 150) * 0.62 + Math.max(0, 80 - y) * 0.26 + Math.sin(y / 11) * 1.2;
  const BK = ["#b07c4c", "#8a5832", "#6a4022", "#482a14"];
  RB.cz = 0.14;
  for (const [x0, y0, x1, y1, w] of [[cx - 12, 84, cx - 128, 34, 8], [cx + 12, 78, cx + 128, 30, 8], [cx - 6, 52, cx - 66, 6, 6], [cx + 6, 46, cx + 72, 0, 6]]) {
    const n = Math.hypot(x1 - x0, y1 - y0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 8, ww = w * (1 - t * 0.6);
      for (let j = -ww; j <= ww; j++) P(x, y + j, j < -ww + 2 ? BK[0] : j > ww - 2 ? BK[3] : BK[hash(Math.round(x) >> 2, Math.round(y + j)) > 0.7 ? 2 : 1]);
    }
  }
  for (let y = 0; y < 214; y++) {
    const w = hw(y), sx = Math.sin(y / 23) * 2, x0 = Math.round(cx - w + sx), x1 = Math.round(cx + w + sx);
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / (x1 - x0) + (bay(x, y) - 0.5) * 0.12;
      let i = u < 0.16 ? 0 : u < 0.55 ? 1 : u < 0.84 ? 2 : 3;
      const g = ((Math.round(x - cx + Math.sin(y / 7 + x * 0.21) * 2.2) % 6) + 6) % 6;
      if (g === 0 && i < 3) i++;
      else if (g === 1 && i > 0 && hash(x >> 2, y >> 3) > 0.55) i--;
      P(x, y, BK[i]);
    }
  }
  ell(224, 150, 5, 7, BK[3]); ell(224, 151, 3, 5, "#24120a");
  for (let k = 0; k < 160; k++) { const y = 110 + hash(k, 3) * 100, x = cx - hw(y) + hash(k, 5) * 10; P(x, y, hash(k, 9) > 0.5 ? "#5aa848" : "#3e8a3a"); }
  for (const [dir, ys, len, th] of [[-1, 150, 74, 9], [1, 156, 84, 9], [-1, 176, 50, 6], [1, 178, 56, 6], [-1, 192, 104, 7], [1, 190, 98, 7]]) {
    const sx = cx + dir * hw(ys) * 0.75;
    for (let i = 0; i <= len; i++) {
      const t = i / len, x = sx + dir * i, y = ys + (215 - ys) * Math.pow(t, 0.55) - Math.sin(t * Math.PI) * 5, w = th * (1 - t) + 2;
      for (let j = -w; j <= w; j++) P(x, y + j, j < -w + 2 ? BK[0] : j > w - 2 ? BK[3] : j > 0 ? BK[2] : BK[1]);
    }
  }
  const LV = ["#b6e47c", "#6fc24e", "#3f9a44", "#24653a"], LM = ["#94d468", "#52ae48", "#30823e", "#1d5832"], LD = ["#6ab456", "#3c8c3e", "#24683a", "#16462a"];
  const r = rng(4), cl = [];
  for (let i = 0; i < 76; i++) {
    const x = 92 + r() * 276, edge = Math.abs(x - 240) / 150;
    cl.push([x, -18 + r() * 54 + edge * 24, 12 + r() * 14 - edge * 6]);
  }
  // lumpy underside hanging from the mass (drawn first, so it sits behind and in shade)
  for (let x = 100; x <= 380; x += 15) { const edge = Math.abs(x - 240) / 150; cl.push([x + (hash(x, 1) - 0.5) * 8, 50 + edge * 18 + hash(x, 2) * 12, 10 + hash(x, 3) * 5]); }
  cl.forEach(([x, y, rr]) => clump(Math.round(x), Math.round(y + 4), Math.round(rr), ["#2a6a36", "#1f5a30", "#174a28", "#103a20"]));
  cl.sort((a, b) => b[1] - a[1]).forEach(([x, y, rr]) => clump(Math.round(x), Math.round(y), Math.round(rr), y > 48 ? LD : y > 26 ? LM : LV));
  for (let k = 0; k < 22; k++) {
    const x = 100 + hash(k, 1) * 280, y0 = 66 + hash(k, 2) * 18, len = 12 + hash(k, 3) * 40;
    for (let i = 0; i < len; i++) { const vx = x + Math.sin(i / 6 + k) * 1.2; P(vx, y0 + i, i % 5 === 0 ? LV[1] : LV[2]); if (i % 6 === 3) P(vx + 1, y0 + i, LV[1]); }
    if (hash(k, 4) > 0.5) { P(x, y0 + len, "#ff8ab0"); P(x + 1, y0 + len, "#ffd0e0"); }
  }
}
// a jungle-covered hill: canopy crowns along the ridge and scattered over its face
function jungle(x0, x1, base, waves, seed, cols, bottom = 206) {
  const r = rng(seed), ph = waves.map(() => r() * 100), top = [];
  for (let x = x0; x < x1; x++) {
    let h = base;
    waves.forEach(([a, p], i) => (h -= Math.sin(x / p + ph[i]) * a));
    const e = Math.min(x - x0, x1 - 1 - x) / 46;
    if (e < 1) h += (bottom - h) * (1 - e) * (1 - e);
    top[x] = Math.round(h);
    for (let y = top[x]; y < bottom; y++) {
      const v = y - top[x] + (hash(x >> 1, y >> 1) - 0.5) * 8 + (bay(x, y) - 0.5) * 4;
      P(x, y, v < 9 ? cols[2] : cols[3]);
    }
  }
  const cr = [];
  for (let x = x0 + 4; x < x1 - 4; x += 4 + Math.floor(r() * 4)) if (top[x] < bottom - 4) cr.push([x, top[x] + 3, 3 + Math.floor(r() * 4)]);
  for (let i = 0, n = Math.floor((x1 - x0) / 3); i < n; i++) {
    const x = Math.floor(x0 + 4 + r() * (x1 - x0 - 8)), y = top[x] + 7 + r() * (bottom - top[x] - 9);
    if (y < bottom - 3) cr.push([x, Math.round(y), 2 + Math.floor(r() * 4)]);
  }
  cr.sort((a, b) => a[1] - b[1]).forEach(([x, y, rr]) => clump(x, y, rr, cols));
  return top;
}
function palm(bx, by, lean, h, seed) {
  RB.cz = 0.04;
  const TR = ["#c8945a", "#9a6a3a", "#6e4624"], pts = [];
  for (let i = 0; i <= h; i++) {
    const t = i / h, x = bx + lean * t * t * 34, y = by - i, w = Math.round(3.2 - t * 1.4);
    pts.push([x, y]);
    for (let j = -w; j <= w; j++) P(x + j, y, i % 6 === 0 ? TR[2] : j <= -w + 1 ? TR[0] : j >= w ? TR[2] : TR[1]);
  }
  const [tx, ty] = pts[h], LF = ["#9ad86a", "#4fae4a", "#2e7a3a"];
  for (const a of [-2.95, -2.5, -2.05, -1.35, -0.9, -0.4, 0.05, -1.65]) {
    const len = 26 + hash(seed, Math.round(a * 10) + 50) * 10;
    for (let s = 0; s < len; s++) {
      const u = s / len, x = tx + Math.cos(a) * s, y = ty + Math.sin(a) * s + u * u * 16;
      P(x, y, LF[0]); P(x, y + 1, LF[1]);
      if (s % 2 === 0 && s > 2) { const ll = Math.round((1 - u) * 5 + 2); for (let k = 1; k <= ll; k++) P(x + Math.sign(Math.cos(a)) * k * 0.4, y + 1 + k, k > ll - 2 ? LF[2] : LF[1]); }
    }
  }
  disc(Math.round(tx) - 2, ty + 3, 2, "#6a4220"); disc(Math.round(tx) + 2, ty + 4, 2, "#5a3618"); P(Math.round(tx) - 3, ty + 2, "#9a6a3a");
}
function rock(cx, by, w, h, moss) {
  const RK = ["#c8c2b4", "#a29c8e", "#7a756a", "#55514a"], MS = ["#8fd468", "#4fa84a"];
  for (let y = by - h; y <= by; y++) for (let x = cx - w; x <= cx + w; x++) {
    const nx = (x - cx) / w, ny = (y - by) / h, d = nx * nx + ny * ny + (hash(x, y >> 1) - 0.5) * 0.15;
    if (d > 1) continue;
    const l = -nx * 0.6 - (ny + 0.5) * 0.9 + (bay(x, y) - 0.5) * 0.3;
    let c = l > 0.75 ? RK[0] : l > 0.35 ? RK[1] : l > -0.1 ? RK[2] : RK[3];
    if (moss && ny < -0.6 && hash(x, y) > 0.25) c = l > 0.5 ? MS[0] : MS[1];
    P(x, y, c);
  }
}
function mushroom(env, x, y, s) {
  const glowing = env.lk > 0.7;
  R(x, y - s, 2, s, "#efe6d6"); P(x + 1, y - s, "#cfc4b0");
  const cz = RB.cz; if (glowing) RB.cz = -1;
  for (let j = 0; j < 3; j++) HL(x - 2 + j, x + 3 - j, y - s - 1 - j, glowing ? (j ? "#9ff8ff" : "#5ad8ff") : j ? "#f05a4a" : "#c03a30");
  P(x - 1, y - s - 2, "#ffffff");
  RB.cz = cz;
  if (glowing) env.lights.push({ x: x + 1, y: y - s - 2, r: 16, col: "#4ad0ff", a: 0.5 });
}
function signpost(x, y, w, h) {
  RB.cz = 0.02;
  for (const gx of [x + 8, x + w - 12]) { R(gx, y + h, 4, 214 - y - h, "#6a4426"); VL(gx, y + h, 213, "#8a5a32"); }
  R(x, y, w, h, "#b07a46"); HL(x, x + w - 1, y, "#d8a46c"); HL(x, x + w - 1, y + h - 1, "#6a4426");
  HL(x, x + w - 1, y + (h >> 1), "#8a5a32"); VL(x, y, y + h - 1, "#d8a46c"); VL(x + w - 1, y, y + h - 1, "#6a4426");
  for (const [gx, gy] of [[x + 2, y + 2], [x + w - 3, y + 2], [x + 2, y + h - 3], [x + w - 3, y + h - 3]]) P(gx, gy, "#3a2a1a");
  for (let i = 0; i < 10; i++) P(x + 9 + (i % 2), y + h + 2 + i * 1.5, i % 3 ? "#4fa84a" : "#8fd468");
}

// =====================================================================
const SCENES = {
  guild: {
    name: "FAIRY TAIL GUILD",
    walk: [GROUND_TOP, GROUND_BOT],
    draw(env) {
      const T = env.T;
      paintSky(env, 205, 3, { sunrise: [176, 60], sunset: [372, 92] });
      cloud(70, 58, 64, 4, T.cloud); cloud(300, 40, 80, 9, T.cloud);
      endSky(env);
      RB.cz = 0.92;
      ridge(150, [[16, 41], [9, 17], [3, 6]], 5, (x, y, d) => (d < 2 ? "#9aa8d8" : d < 7 && hash(x, y) > 0.5 ? "#8a98cc" : "#7d8bc0"));
      RB.cz = 0.75;
      ridge(172, [[8, 33], [4, 11], [1.5, 3]], 8, (x, y, d) => (d < 2 ? "#6e9a8a" : (d + (bay(x, y) > 0.5 ? 1 : 0)) % 9 === 0 ? "#4e7a6e" : "#5a8a7a"));
      townSilhouette(env);
      cathedral(env);
      RB.cz = 0.3;
      house(env, 104, 212, 30, 74, { wall: "#e8d2ae", shade: "#c8ae88", roof: ["#4a6aa8", "#2e467a", "#6a8ac8"], gable: true, chimney: true });
      house(env, 344, 212, 40, 70, { wall: "#ead8ea", shade: "#c8b2ca", roof: ["#7a4fa0", "#523072", "#9a70c0"], chimney: true });
      house(env, 418, 212, 46, 82, { wall: "#f0dcb4", shade: "#d0b890", roof: ["#c2603b", "#8a3e24", "#e08a5a"], gable: true });
      house(env, 456, 212, 40, 66, { wall: "#dfe6ee", shade: "#b8c2d0", roof: ["#3f7a6a", "#285448", "#5a9a88"], chimney: true });
      RB.cz = 0.16;
      house(env, -10, 212, 44, 56, { wall: "#f1dcb4", shade: "#d2ba92", roof: ["#b5473a", "#7e2a22", "#d86a5a"], door: true, chimney: true });
      house(env, 378, 212, 40, 44, { wall: "#e4c6c6", shade: "#c4a2a2", roof: ["#c2603b", "#8a3e24", "#e08a5a"], door: true });
      for (let i = 0; i < 44; i++) for (let j = 0; j < 6; j++) P(376 + i, 186 + j + (j === 5 && i % 4 < 2 ? 1 : 0), Math.floor(i / 4) % 2 ? "#fff4e8" : "#e8464a");
      HL(376, 419, 185, "#7e2a22");
      guildHall(env);
      sakura(env, 456, 214);
      barrel(40, 214); barrel(50, 214); crate(420, 214, 9); crate(428, 214, 7); crate(424, 205, 6);
      plaza();
      lamp(env, 118, 214); lamp(env, 362, 214);
      bunting(env, 0, 148, 118, 158, 9); bunting(env, 362, 158, 480, 150, 9);
      env.cloudSprites = [[0, 26, 90, 1, 0.0035], [210, 54, 60, 2, 0.0026], [380, 16, 72, 3, 0.003]];
      env.birds = true;
      env.petals = { x0: 410, x1: 490, y0: 84, y1: 140 };
      env.fireflies = [[400, 150, 80, 50, 8]];
    },
    signs: [
      { text: "FAIRY TAIL", x: 240, y: 158, size: 6, color: "#ffd86b", glow: "#ff8a2b" },
      { text: "MAGNOLIA", x: 104, y: 86, size: 9, color: "#ffffff", glow: "#ff7ad9", outline: "#6a2a7a", arc: true },
    ],
  },

  spirit: {
    name: "CELESTIAL SPIRIT WORLD",
    walk: [GROUND_TOP, GROUND_BOT],
    draw(env) {
      const SP = SPIRIT[env.tod];
      env.grade = { amb: [1, 1, 1], tint: null, fog: SP.fog, fogAmt: 0.85 };
      RB.cz = -1; RB.layer = 0;
      R(0, 0, VW, VH, vgrad(0, 206, SP.sky, 7));
      nebula(110, 70, 130, SP.neb[0], 0.34, 3);
      nebula(370, 120, 150, SP.neb[2], 0.3, 5);
      nebula(260, 26, 100, SP.neb[1], 0.22, 9);
      galaxy("#efe2ff", 11);
      stars(1, 21, 205);
      constellation([[28, 36], [48, 26], [70, 38], [62, 58], [40, 54]], "#ffe0ff");
      constellation([[300, 14], [318, 30], [340, 22], [352, 40]], "#ffe0ff");
      constellation([[120, 150], [136, 132], [154, 146], [170, 128]], "#ffe0ff");
      planet(408, 58, 24, SP.planet, ["#fff0d0", "#e0b8ff", "#a08ae0"]);
      disc(70, 120, 6, SP.planet[1]); disc(68, 118, 4, SP.planet[2]); P(66, 116, SP.planet[3]);
      endSky(env);
      RB.cz = 0.62;
      floatIsland(env, 150, 74, 30, 14, 2, false); floatIsland(env, 336, 92, 26, 12, 6, false);
      palace(env);
      RB.cz = 0.34;
      floatIsland(env, 240, 150, 150, 52, 1);
      R(178, 154, 124, 12, "#ffd86a"); R(179, 155, 122, 10, "#2a1a5a"); R(179, 155, 122, 1, "#4a3a8a");
      RB.cz = 0.2;
      floatIsland(env, 74, 118, 84, 44, 3); floatIsland(env, 408, 134, 72, 38, 4);
      RB.cz = 0.06;
      obelisk(env, 26, 118, 214, 8); obelisk(env, 454, 126, 214, 8);
      spiritFloor(env, SP);
      for (const [x, s] of [[14, 10], [44, 7], [436, 9], [470, 12], [120, 5], [362, 6]]) { RB.cz = 0.05; crystal(env, x, 210, Math.max(2, s >> 2), s); }
      env.falls = [[42, 124, 80], [110, 126, 70], [378, 140, 66], [444, 140, 70]];
      env.keys = [[150, 46], [214, 22], [318, 64], [62, 84]];
      env.sparkles = true;
    },
    signs: [
      { text: "CELESTIAL SPIRIT WORLD", x: 240, y: 160, size: 5, color: "#fff6c8", glow: "#b48cff" },
      { text: "STELLA", x: 96, y: 92, size: 9, color: "#ffffff", glow: "#ff7ad9", outline: "#3a2a8a", arc: true },
    ],
  },

  tenrou: {
    name: "TENROU ISLAND",
    walk: [GROUND_TOP + 2, GROUND_BOT],
    draw(env) {
      const T = env.T;
      paintSky(env, 162, 9);
      cloud(60, 128, 70, 3, T.cloud); cloud(420, 136, 58, 8, T.cloud);
      endSky(env);
      const sea = vgrad(160, 206, ["#8cd0f2", "#56a8dc", "#3a8ccc", "#2aa8bc"], 5);
      for (let y = 160; y < 206; y++) { RB.cz = 0.62 - ((y - 160) / 46) * 0.5; for (let x = 0; x < VW; x++) P(x, y, sea); }
      RB.cz = 0.4;
      for (let k = 0; k < 140; k++) { const y = 161 + Math.floor(Math.pow(hash(k, 1), 1.4) * 44), x = hash(k, 2) * VW, len = 2 + (y - 160) * 0.18; HL(x, x + len, y, "#bfe8ff"); }
      const bx = T.body === "sunrise" ? 92 : T.body === "sunset" ? 392 : 400, bc = T.body === "moon" ? "#dfe6ff" : T.body === "sunset" ? "#ffc080" : "#fff2c0";
      RB.cz = -1;
      for (let y = 161; y < 206; y += 2) { const w = 4 + (y - 160) * 0.45 + hash(y, 7) * 6; if (hash(y, 3) > 0.25) HL(bx - w / 2 + (hash(y, 5) - 0.5) * 6, bx + w / 2, y, bc); }
      RB.cz = 0.8;
      ridge(158, [[6, 9], [3, 4]], 13, () => "#5a8a7a", 0, 70, 161); ridge(156, [[7, 10], [3, 4]], 17, () => "#5a8a7a", 420, 480, 161);
      RB.cz = 0.56;
      jungle(60, 420, 130, [[16, 60], [5, 13], [2, 4]], 21, ["#7cc46a", "#4f9a56", "#3a7e4c", "#2c6642"]);
      RB.cz = 0.34;
      jungle(30, 450, 154, [[8, 30], [4, 9], [2, 3]], 22, ["#9ad86a", "#58b04c", "#36843e", "#246634"]);
      tenrouTree();
      RB.cz = 0.03;
      const sand = vgrad(206, 270, ["#c8a878", "#e8cc94", "#f2daa4", "#f6e2b4"], 4);
      R(0, 206, VW, 64, (x, y) => {
        const h = hash(x, y), wet = (x < 64 || x > 416) && y < 210 + hash(x >> 2, 1) * 3;
        if (wet) return y === 206 && hash(x, 3) > 0.3 ? "#f4fbff" : "#b8a074";
        const rip = Math.sin(x * 0.07 + y * 0.95 + Math.sin(x * 0.031) * 2.4);
        if (rip > 0.94 && hash(x >> 3, y) > 0.35) return "#dcc08a";
        return h < 0.06 ? "#d6b67e" : h > 0.97 ? "#fff6dc" : sand(x, y);
      });
      for (const [x, y, c] of [[150, 240, "#ffd0e0"], [318, 252, "#fff4e8"], [70, 258, "#ffc0a0"], [412, 236, "#ffd0e0"]]) { P(x, y, c); P(x + 1, y, c); P(x, y - 1, c); }
      { const x = 336, y = 224; for (const [dx, dy] of [[0, 0], [-1, 1], [1, 1], [0, 2], [-2, 1], [2, 1], [0, -1]]) P(x + dx, y + dy, "#ff8a5a"); }
      rock(58, 214, 12, 9, true); rock(74, 214, 7, 5, true); rock(372, 216, 10, 7, true); rock(30, 240, 8, 5, false);
      for (const [x, y, s] of [[188, 212, 4], [196, 213, 3], [292, 213, 5], [300, 214, 3], [176, 214, 3]]) mushroom(env, x, y, s);
      for (const [x, y, r] of [[160, 210, 6], [318, 211, 7], [136, 212, 5], [346, 212, 5]]) clump(x, y, r, ["#8fd468", "#4fa84a", "#2f7a3a", "#1f5a30"]);
      palm(30, 232, 1, 104, 1); palm(452, 230, -1, 96, 2);
      signpost(80, 184, 78, 15);
      env.cloudSprites = [[40, 102, 70, 1, 0.003], [300, 118, 56, 2, 0.0024]];
      env.birds = true; env.seagulls = true;
      env.leaves = { x0: 90, x1: 390, y0: 70, y1: 100 };
      env.fireflies = [[120, 150, 240, 60, 18]];
      env.seaX = bx;
    },
    signs: [
      { text: "TENROU ISLAND", x: 119, y: 191.5, size: 5, color: "#ffffff", glow: "#3fa34d" },
      { text: "TENROU", x: 240, y: 30, size: 9, color: "#ffffff", glow: "#9af07a", outline: "#1a4a2a", arc: true },
    ],
  },
};

// ---------- build a background (cached per scene + time of day by main.js) ----------
function finishRaster(g, lights, lk) {
  const d = RB.d, z = RB.z, n = RB.w * RB.h, amb = g.amb, tint = g.tint ? rgb(g.tint[0]) : null, ta = g.tint ? g.tint[1] : 0, fog = rgb(g.fog), fa = g.fogAmt;
  for (let i = 0; i < n; i++) {
    const zz = z[i];
    if (zz < 0) continue;
    const k = i << 2;
    let r = d[k] * amb[0], gg = d[k + 1] * amb[1], b = d[k + 2] * amb[2];
    if (tint) { r += (tint[0] - r) * ta; gg += (tint[1] - gg) * ta; b += (tint[2] - b) * ta; }
    const f = Math.min(1, zz * fa);
    if (f > 0) { r += (fog[0] - r) * f; gg += (fog[1] - gg) * f; b += (fog[2] - b) * f; }
    d[k] = r; d[k + 1] = gg; d[k + 2] = b;
  }
  if (lk <= 0) return;
  for (const L of lights) {
    const c = rgb(L.col), a0 = (L.a || 0.4) * lk, r = L.r, sy = L.sy || 1;
    for (let y = Math.max(0, Math.floor(L.y - r / sy)); y < Math.min(RB.h, Math.ceil(L.y + r / sy)); y++)
      for (let x = Math.max(0, Math.floor(L.x - r)); x < Math.min(RB.w, Math.ceil(L.x + r)); x++) {
        const dd = Math.hypot(x - L.x, (y - L.y) * sy) / r;
        if (dd >= 1) continue;
        const kk = Math.floor((1 - dd) * (1 - dd) * 5 + bay(x, y)) / 5;
        if (kk <= 0) continue;
        const k = (y * RB.w + x) << 2, a = kk * a0;
        d[k] += c[0] * a; d[k + 1] += c[1] * a; d[k + 2] += c[2] * a;
      }
  }
}

function buildBackground(sceneId, tod) {
  const T = TIMES[tod];
  RB = newRaster(VW, VH);
  const env = { T, tod, lk: sceneId === "spirit" ? 1 : T.lights, lights: [], smoke: [], cloudSprites: [] };
  SCENES[sceneId].draw(env);
  const g = env.grade || T;
  finishRaster(g, env.lights, env.lk);
  const front = makeCanvas(VW, VH), sky = makeCanvas(VW, VH);
  const fd = new ImageData(VW, VH);
  fd.data.set(RB.d);
  for (let i = 0; i < VW * VH; i++) if (!RB.m[i]) fd.data[(i << 2) + 3] = 0;
  front.getContext("2d").putImageData(fd, 0, 0);
  sky.getContext("2d").putImageData(new ImageData(env.skyData, VW, VH), 0, 0);
  const r = rng(sceneId.length * 99 + tod.length);
  const bg = {
    sky, front, g, tod, scene: sceneId, smoke: env.smoke, flag: env.flag, petals: env.petals, leaves: env.leaves,
    fireflies: env.fireflies, falls: env.falls, keys: env.keys, sparkles: env.sparkles, seaX: env.seaX,
    birds: env.birds && T.birds ? (env.seagulls ? "#f4f4f8" : T.birds) : null,
    clouds: env.cloudSprites.map(([x, y, w, seed, sp]) => ({ img: cloudSprite(w, seed + 40, T.cloud), x, y, sp })),
    twinkles: Array.from({ length: 36 }, () => [Math.floor(r() * VW), Math.floor(r() * (sceneId === "spirit" ? 200 : 140)), r() * 6.28]),
    cols: {},
  };
  bg.col = (hex, z = 0) => bg.cols[hex + z] || (bg.cols[hex + z] = gradeHex(hex, g, z));
  RB = null;
  return bg;
}

// ---------- animated layers (drawn each frame in internal coordinates) ----------
// "back": behind the buildings (clouds, birds, stars) · "mid": on the scene · "front": over the characters
function px(c, x, y, w, h, col, a = 1) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); c.globalAlpha = 1; }
function drawSceneFx(c, sceneId, tod, t, bg, layer) {
  const T = TIMES[tod];
  if (layer === "back") {
    bg.clouds.forEach((cl) => {
      const span = VW + cl.img.width;
      let x = (cl.x + t * cl.sp) % span; if (x < 0) x += span;
      c.drawImage(cl.img, Math.round(x - cl.img.width), cl.y);
    });
    const tw = sceneId === "spirit" ? 1 : T.stars;
    if (tw > 0) bg.twinkles.forEach(([x, y, ph], i) => {
      const s = Math.sin(t / 420 + ph * 3);
      if (s > 0.55 && i < 36 * tw) {
        const a = (s - 0.55) / 0.45; px(c, x, y - 1, 1, 3, "#ffffff", a); px(c, x - 1, y, 3, 1, "#ffffff", a);
        if (s > 0.9) { px(c, x, y - 2, 1, 5, "#ffffff", a * 0.5); px(c, x - 2, y, 5, 1, "#ffffff", a * 0.5); }
      }
    });
    if (tw >= 0.5) {
      const cyc = Math.floor(t / 9000), p = (t % 9000) / 1100;
      if (p < 1) {
        const x0 = 40 + hash(cyc, 1) * 320, y0 = 8 + hash(cyc, 2) * 50;
        for (let k = 0; k < 18; k++) { const q = p - k * 0.012; if (q < 0) break; px(c, x0 + q * 140, y0 + q * 56, 1, 1, k ? "#cfe0ff" : "#ffffff", (1 - k / 18) * (1 - p * 0.6)); }
      }
    }
    if (bg.birds) for (let i = 0; i < 5; i++) {
      const x = ((t * 0.016 + i * 19 + (i % 2) * 7) % (VW + 120)) - 60, y = 64 + ((i * 7) % 18) + Math.sin(t / 700 + i) * 3, f = Math.floor(t / 170 + i) % 2;
      px(c, x - 2, y + (f ? -1 : 1), 1, 1, bg.birds); px(c, x + 2, y + (f ? -1 : 1), 1, 1, bg.birds); px(c, x - 1, y, 3, 1, bg.birds);
    }
    return;
  }
  if (layer === "mid") {
    if (bg.flag) {
      const { x, y } = bg.flag, O = bg.col("#ff8a2b"), OD = bg.col("#c9561a"), W = bg.col("#fff4e0");
      for (let i = 0; i < 16; i++) {
        const off = Math.round(Math.sin(t / 170 - i * 0.55) * (i / 15) * 1.8);
        for (let j = 0; j < 9; j++) {
          const e = i >= 5 && i <= 10 && j >= 2 && j <= 6 && EMBLEM[j - 1][i - 4] === "#";
          px(c, x + i, y + j + off, 1, 1, e ? W : j === 8 ? OD : O);
        }
      }
    }
    bg.smoke.forEach(([sx, sy], si) => {
      c.fillStyle = bg.col("#e8e4ee");
      for (let k = 0; k < 6; k++) {
        const u = ((t / 1000 + k * 0.62 + si * 0.3) % 3.7) / 3.7, x = sx + u * 14 + Math.sin(t / 600 + k) * 1.5, y = sy - u * 34, r = 1 + u * 3.2;
        c.globalAlpha = (1 - u) * 0.45;
        for (let yy = -r; yy <= r; yy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy))); c.fillRect(Math.round(x - w), Math.round(y + yy), w * 2 + 1, 1); }
      }
      c.globalAlpha = 1;
    });
    if (sceneId === "tenrou") {
      const bc = T.body === "moon" ? "#ffffff" : "#fff6d0", gl = bg.col("#e6f6ff"), wh = bg.col("#ffffff");
      for (let i = 0; i < 46; i++) {
        const y = 162 + Math.floor(Math.pow(hash(i, 11), 1.3) * 42), near = i < 16, x = near ? bg.seaX + (hash(i, 12) - 0.5) * (10 + (y - 160) * 0.6) : hash(i, 13) * VW;
        const s = Math.sin(t / 260 + i * 1.7);
        if (s > 0.6) px(c, x, y, near ? 2 : 1, 1, near ? bc : gl, (s - 0.6) * 2.5);
      }
      const fy = 206 + Math.sin(t / 1100) * 1.6;
      const shore = (x) => Math.max(0, Math.min(1, x < 240 ? (70 - x) / 20 : (x - 410) / 20));
      for (let x = 0; x < VW; x++) { const k = shore(x); if (k > 0 && hash(x >> 2, Math.floor(t / 500) + (x >> 4)) > 0.2) px(c, x, fy + ((x * 7) % 5 === 0 ? 1 : 0), 1, 1, wh, 0.85 * k); }
      for (let x = 0; x < VW; x += 3) { const k = shore(x); if (k > 0) px(c, x, fy + 3 + Math.sin(x / 13 + t / 700), 2, 1, wh, 0.35 * k); }
    }
    if (sceneId === "spirit") {
      for (let k = 0; k < 18; k++) {
        const a = t / 2600 + (k / 18) * Math.PI * 2;
        px(c, 240 + Math.cos(a) * 93, 238 + Math.sin(a) * 18.2, 2, 1, "#fff6c8", 0.75 + 0.25 * Math.sin(t / 200 + k));
      }
      const pulse = 0.5 + 0.5 * Math.sin(t / 500);
      px(c, 240, 30 - pulse * 2, 1, 7 + Math.round(pulse * 4), "#ffffff", 0.9); px(c, 236 - pulse * 2, 34, 9 + Math.round(pulse * 4), 1, "#ffffff", 0.9);
      (bg.falls || []).forEach(([fx, fy, len], fi) => {
        for (let k = 0; k < 14; k++) {
          const u = (t * 0.00045 + k / 14 + fi * 0.13) % 1;
          px(c, fx + Math.sin(u * 9 + k) * 1.5, fy + u * len, 1, k % 3 ? 1 : 2, k % 2 ? "#c8f6ff" : "#ffffff", (1 - u) * 0.9);
        }
      });
      (bg.keys || []).forEach(([x, ky], i) => {
        const y = ky + Math.sin(t / 650 + i * 1.3) * 4, G = "#ffd23a", GD = "#c8901a";
        px(c, x - 2, y - 2, 5, 5, G); px(c, x - 1, y - 1, 3, 3, "#3b1d78"); px(c, x, y + 3, 1, 9, G); px(c, x + 1, y + 3, 1, 9, GD);
        px(c, x + 2, y + 8, 3, 1, G); px(c, x + 2, y + 10, 2, 1, G);
        if (Math.sin(t / 300 + i) > 0.8) { px(c, x + 4, y - 4, 1, 3, "#ffffff"); px(c, x + 3, y - 3, 3, 1, "#ffffff"); }
      });
    }
    return;
  }
  // "front" layer
  if (bg.petals) {
    const { x0, x1, y0, y1 } = bg.petals, P1 = bg.col("#ffc6dc"), P2 = bg.col("#ff9ec4");
    for (let i = 0; i < 20; i++) {
      const per = 9000 + i * 430, u = ((t + i * 977) % per) / per, x = x0 + hash(i, 1) * (x1 - x0) - u * 240 + Math.sin(t / 600 + i) * 6, y = y0 + hash(i, 2) * (y1 - y0) + u * 150;
      if (y < VH - 6 && x > -4) px(c, x, y, Math.sin(t / 240 + i) > 0 ? 2 : 1, 1, i % 2 ? P1 : P2, u > 0.9 ? (1 - u) * 10 : 1);
    }
  }
  if (bg.leaves) {
    const { x0, x1, y0, y1 } = bg.leaves, L1 = bg.col("#8fd468"), L2 = bg.col("#5aae4a");
    for (let i = 0; i < 12; i++) {
      const per = 12000 + i * 700, u = ((t + i * 1531) % per) / per, x = x0 + hash(i, 3) * (x1 - x0) + Math.sin(t / 700 + i) * 10 - u * 40, y = y0 + hash(i, 4) * (y1 - y0) + u * 170;
      if (y < VH - 6) { const f = Math.sin(t / 200 + i) > 0; px(c, x, y, f ? 2 : 1, f ? 1 : 2, i % 2 ? L1 : L2, u > 0.9 ? (1 - u) * 10 : 1); }
    }
  }
  if (bg.sparkles) for (let i = 0; i < 26; i++) {
    const u = (t * 0.00012 + hash(i, 7)) % 1, x = hash(i, 8) * VW + Math.sin(t / 900 + i) * 4, y = 266 - u * 130, s = Math.sin(t / 180 + i * 2);
    px(c, x, y, 1, 1, i % 3 ? "#e8dcff" : "#fff6c8", (1 - u) * (0.5 + 0.5 * s));
    if (s > 0.85) { px(c, x - 1, y, 3, 1, "#ffffff", (1 - u) * 0.6); px(c, x, y - 1, 1, 3, "#ffffff", (1 - u) * 0.6); }
  }
  if (bg.fireflies && T.lights >= 0.8) bg.fireflies.forEach(([fx, fy, w, h, n]) => {
    for (let i = 0; i < n; i++) {
      const x = fx + (Math.sin(t / 1300 + i * 2.1) * 0.5 + 0.5) * w, y = fy + (Math.sin(t / 1700 + i * 1.3) * 0.5 + 0.5) * h + Math.sin(t / 300 + i) * 2, a = 0.5 + 0.5 * Math.sin(t / 380 + i * 3);
      px(c, x - 1, y - 1, 3, 3, "#d8ff7a", a * 0.25); px(c, x, y, 1, 1, "#f4ffb0", a);
    }
  });
}
