// ============ Pixel backgrounds: Guild, Celestial Spirit World, Tenrou Island ============
const VW = 400, VH = 225;          // internal pixel resolution
const GROUND_TOP = 178, GROUND_BOT = 219;

function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function disc(c, cx, cy, r, col) {
  c.fillStyle = col;
  for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); }
}
function ring(c, cx, cy, rx, ry, col, rot = 0, step = 0.02) {
  c.fillStyle = col;
  for (let a = 0; a < Math.PI * 2; a += step) {
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    c.fillRect(Math.round(cx + x * Math.cos(rot) - y * Math.sin(rot)), Math.round(cy + x * Math.sin(rot) + y * Math.cos(rot)), 2, 2);
  }
}
function lerpCol(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) + ((((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = ((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = (pa & 255) + (((pb & 255) - (pa & 255)) * t);
  return `rgb(${r | 0},${g | 0},${bl | 0})`;
}
function bandedSky(c, top, bot, h = VH, bands = 14) {
  const bh = Math.ceil(h / bands);
  for (let i = 0; i < bands; i++) rect(c, 0, i * bh, VW, bh, lerpCol(top, bot, i / (bands - 1)));
}
// deterministic random
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

// ---------- Time of day ----------
const TIMES = {
  dawn:  { sky: ["#3b2d6e", "#ff9e7a"], tint: ["#ff7a4a", 0.10], stars: 0.25, lights: true,  body: "sunLow" },
  day:   { sky: ["#3f8ff0", "#bfe6ff"], tint: null,              stars: 0,    lights: false, body: "sun" },
  dusk:  { sky: ["#2e1856", "#ff6f91"], tint: ["#6a2a8a", 0.18], stars: 0.45, lights: true,  body: "sunset" },
  night: { sky: ["#080722", "#2a1b5a"], tint: ["#0a0830", 0.42], stars: 1,    lights: true,  body: "moon" },
};

function drawSkyBody(c, kind) {
  if (kind === "sun") { disc(c, 330, 38, 16, "#fff3b0"); disc(c, 330, 38, 12, "#ffe066"); }
  if (kind === "sunLow") { disc(c, 70, 128, 20, "#ffd1a0"); disc(c, 70, 128, 15, "#ffb36b"); }
  if (kind === "sunset") { disc(c, 335, 132, 22, "#ff9a6b"); disc(c, 335, 132, 17, "#ff6a4a"); }
  if (kind === "moon") { disc(c, 322, 40, 14, "#fff6d8"); disc(c, 317, 36, 3, "#e8dcb4"); disc(c, 327, 45, 2, "#e8dcb4"); disc(c, 324, 33, 1, "#e8dcb4"); }
}
function drawStars(c, amount, seed = 7) {
  if (!amount) return;
  const r = rng(seed);
  for (let i = 0; i < 140 * amount; i++) {
    const x = r() * VW, y = r() * 140, s = r() < 0.15 ? 2 : 1;
    rect(c, x, y, s, s, r() < 0.5 ? "#ffffff" : "#ffd6f5");
  }
}
function cloud(c, x, y, s, col) {
  rect(c, x, y + 4 * s, 30 * s, 5 * s, col);
  rect(c, x + 5 * s, y, 14 * s, 6 * s, col);
  rect(c, x + 15 * s, y + 2 * s, 11 * s, 4 * s, col);
}

// ---------- Scenes ----------
function house(c, x, y, w, h, wall, roof, r) {
  rect(c, x, y, w, h, wall);
  for (let i = 0; i < 6; i++) rect(c, x - 2 + i, y - 6 + i, w + 4 - i * 2, 1, roof);
  rect(c, x - 2, y - 1, w + 4, 2, roof);
  const wins = [];
  for (let wy = y + 4; wy < y + h - 6; wy += 9)
    for (let wx = x + 3; wx < x + w - 4; wx += 7) { rect(c, wx, wy, 3, 4, "#3b2b4a"); wins.push([wx, wy, 3, 4, r() < 0.7]); }
  return wins;
}

const SCENES = {
  guild: {
    name: "FAIRY TAIL GUILD",
    walk: [GROUND_TOP, GROUND_BOT],
    draw(c, T) {
      const r = rng(11);
      bandedSky(c, T.sky[0], T.sky[1], 175);
      drawStars(c, T.stars, 3);
      drawSkyBody(c, T.body);
      // far hills
      for (let x = 0; x < VW; x++) {
        const h = 22 + Math.sin(x / 31) * 8 + Math.sin(x / 13) * 3;
        rect(c, x, 150 - h, 1, h + 30, "#5d6fa8");
      }
      const wins = [];
      // Kardia cathedral (left)
      rect(c, 22, 70, 40, 100, "#c9c2d6"); rect(c, 36, 30, 12, 40, "#c9c2d6");
      for (let i = 0; i < 18; i++) rect(c, 42 - i / 3, 12 + i, 1 + (i / 3) * 2, 1, "#5a4f8a");
      rect(c, 41, 6, 2, 8, "#e8c45a"); rect(c, 39, 8, 6, 2, "#e8c45a");
      for (let i = 0; i < 10; i++) rect(c, 20 + i, 70 - i, 44 - i * 2, 1, "#5a4f8a");
      rect(c, 36, 85, 12, 16, "#3b2b4a"); disc(c, 42, 85, 6, "#3b2b4a");
      wins.push([38, 86, 8, 14, true]);
      [[28, 100], [50, 100], [28, 125], [50, 125]].forEach(([x, y]) => { rect(c, x, y, 5, 9, "#3b2b4a"); wins.push([x, y, 5, 9, true]); });
      // town houses
      const cols = [["#e9c9a2", "#b5473a"], ["#d9e2ea", "#3f6aa8"], ["#f1dcb4", "#7a4fa0"], ["#e4c6c6", "#c2603b"]];
      [[70, 120, 26, 50], [98, 110, 22, 60], [280, 112, 24, 58], [306, 122, 30, 48], [338, 105, 22, 65], [362, 118, 34, 52]].forEach(([x, y, w, h], i) => {
        wins.push(...house(c, x, y, w, h, cols[i % 4][0], cols[i % 4][1], r));
      });
      // ---- Guild hall ----
      const wall = "#ecd6a8", beam = "#8a5a35", roof = "#d9542b", roofD = "#a83a1e";
      // main body
      rect(c, 128, 96, 144, 74, wall);
      for (let x = 128; x <= 268; x += 20) rect(c, x, 96, 3, 74, beam);
      rect(c, 128, 96, 144, 3, beam); rect(c, 128, 132, 144, 3, beam);
      // main roof (stepped)
      for (let i = 0; i < 16; i++) rect(c, 120 + i * 1.5, 80 + i, 160 - i * 3, 1, i % 4 === 3 ? roofD : roof);
      for (let i = 0; i < 16; i++) rect(c, 116 + i, 96 - i * 0.2, 1, 2, roofD);
      rect(c, 116, 94, 168, 3, roofD);
      // second floor
      rect(c, 160, 58, 80, 24, wall);
      for (let x = 160; x <= 236; x += 19) rect(c, x, 58, 3, 24, beam);
      for (let i = 0; i < 12; i++) rect(c, 152 + i * 1.6, 46 + i, 96 - i * 3.2, 1, i % 4 === 3 ? roofD : roof);
      rect(c, 150, 57, 100, 2, roofD);
      // tower
      rect(c, 186, 26, 28, 22, wall); rect(c, 186, 26, 3, 22, beam); rect(c, 211, 26, 3, 22, beam);
      for (let i = 0; i < 16; i++) rect(c, 200 - i, 10 + i, i * 2 + 1, 1, i % 4 === 3 ? roofD : roof);
      rect(c, 180, 25, 40, 2, roofD);
      disc(c, 200, 36, 6, "#3b2b4a"); wins.push([195, 31, 10, 10, true]);
      // flag
      rect(c, 199, 0, 2, 12, "#5a3a22");
      rect(c, 201, 1, 14, 9, "#ff8a2b"); rect(c, 205, 3, 6, 5, "#ffe0a0");
      // door + windows
      rect(c, 186, 136, 28, 34, "#5a3420"); disc(c, 200, 137, 14, "#5a3420"); rect(c, 199, 125, 2, 45, "#3a2214");
      rect(c, 186, 150, 28, 2, "#3a2214");
      [[138, 106], [158, 106], [228, 106], [248, 106], [138, 142], [158, 142], [228, 142], [248, 142], [170, 64], [216, 64]].forEach(([x, y]) => {
        rect(c, x, y, 12, 14, "#3b2b4a"); rect(c, x + 5, y, 2, 14, beam); wins.push([x, y, 12, 14, true]);
      });
      // banner (text drawn later)
      rect(c, 160, 99, 80, 12, "#7a1f2b"); rect(c, 160, 110, 80, 2, "#4f121b");
      // side flags
      [[124, 100], [268, 100]].forEach(([x, y]) => { rect(c, x, y, 8, 26, "#ff8a2b"); rect(c, x + 2, y + 8, 4, 8, "#ffe0a0"); rect(c, x, y + 26, 2, 2, "#ff8a2b"); rect(c, x + 6, y + 26, 2, 2, "#ff8a2b"); });
      // trees
      [[112, 150], [288, 150], [8, 150], [390, 152]].forEach(([x, y]) => { rect(c, x - 2, y, 4, 22, "#6b4426"); disc(c, x, y - 6, 12, "#3e8f4a"); disc(c, x - 4, y - 10, 7, "#55a85c"); });
      // plaza
      rect(c, 0, 170, VW, 55, "#b9a685");
      for (let y = 174; y < VH; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < VW; x += 12) rect(c, x, y, 11, 5, "#c8b694");
      rect(c, 0, 170, VW, 3, "#8f7d62");
      // path to door
      for (let y = 170; y < VH; y++) rect(c, 186 - (y - 170) * 0.6, y, 28 + (y - 170) * 1.2, 1, "#d9c9a6");
      // lanterns
      const lamps = [[120, 150], [280, 150]];
      lamps.forEach(([x, y]) => { rect(c, x, y, 2, 24, "#3a3040"); rect(c, x - 3, y - 6, 8, 7, "#3a3040"); rect(c, x - 2, y - 5, 6, 5, "#ffd27a"); });
      return { wins, glows: lamps.map(([x, y]) => [x + 1, y - 3]) };
    },
    signs: [
      { text: "FAIRY TAIL", x: 200, y: 106, size: 5, color: "#ffd86b", glow: "#ff8a2b" },
      { text: "MAGNOLIA", x: 92, y: 62, size: 9, color: "#ffffff", glow: "#ff7ad9", arc: true },
    ],
  },

  spirit: {
    name: "CELESTIAL SPIRIT WORLD",
    walk: [GROUND_TOP, GROUND_BOT],
    palette: {
      dawn: ["#2a1a5e", "#ff9ad5"], day: ["#5a6dff", "#e2c6ff"], dusk: ["#3b1466", "#ff6fb5"], night: ["#060219", "#3a1470"],
    },
    draw(c, T, tod) {
      const p = this.palette[tod];
      bandedSky(c, p[0], p[1], VH, 18);
      drawStars(c, Math.max(0.6, T.stars), 21);
      const r = rng(5);
      // constellations
      const groups = [[[30, 30], [52, 22], [70, 34], [64, 52], [44, 48]], [[300, 20], [318, 34], [340, 26], [360, 40], [380, 30]], [[110, 60], [126, 44], [140, 58]]];
      groups.forEach((g) => {
        for (let i = 0; i < g.length - 1; i++) {
          const [x1, y1] = g[i], [x2, y2] = g[i + 1], n = Math.hypot(x2 - x1, y2 - y1);
          for (let k = 0; k < n; k += 2) rect(c, x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n, 1, 1, "rgba(255,220,255,.55)");
        }
        g.forEach(([x, y]) => { rect(c, x - 1, y - 1, 3, 3, "#fff6c8"); rect(c, x - 3, y, 7, 1, "rgba(255,246,200,.6)"); rect(c, x, y - 3, 1, 7, "rgba(255,246,200,.6)"); });
      });
      // big celestial orb
      disc(c, 200, 78, 44, "rgba(255,170,230,.18)");
      disc(c, 200, 78, 36, "#2a1450");
      disc(c, 200, 78, 30, "#3b1d78");
      // star burst
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, len = i % 2 ? 14 : 26;
        for (let k = 0; k < len; k++) rect(c, 200 + Math.cos(a) * k - 1, 78 + Math.sin(a) * k - 1, 3 - (k / len) * 2, 3 - (k / len) * 2, k < 8 ? "#fff6c8" : "#ffd23a");
      }
      disc(c, 200, 78, 8, "#fff6c8");
      // floating islands
      [[60, 120, 44], [330, 110, 50], [140, 145, 26], [270, 148, 28]].forEach(([x, y, w]) => {
        rect(c, x - w / 2, y, w, 5, "#8b7bff"); rect(c, x - w / 2, y, w, 2, "#c9bdff");
        for (let i = 0; i < 10; i++) rect(c, x - w / 2 + i * 2, y + 5 + i, w - i * 4, 1, i % 3 ? "#4b3aa8" : "#3a2b86");
        // crystals
        for (let k = 0; k < 3; k++) {
          const cx = x - w / 3 + k * (w / 3), h = 6 + r() * 10;
          for (let j = 0; j < h; j++) rect(c, cx - (j / h) * 3, y - h + j, 1 + (j / h) * 6, 1, j < 2 ? "#ffffff" : "#9ff0ff");
        }
      });
      // platform ground
      rect(c, 0, 170, VW, 55, "#24164f");
      for (let y = 170; y < VH; y += 9) rect(c, 0, y, VW, 1, "#6f5cff");
      for (let x = -200; x < VW + 200; x += 26) {
        for (let y = 170; y < VH; y++) rect(c, 200 + (x - 200) * (1 + (y - 170) / 40), y, 1, 1, "#6f5cff");
      }
      rect(c, 0, 170, VW, 2, "#d6c9ff");
      return { wins: [], glows: [] };
    },
    signs: [
      { text: "CELESTIAL SPIRIT WORLD", x: 200, y: 150, size: 6, color: "#fff6c8", glow: "#b48cff" },
      { text: "STELLA", x: 80, y: 95, size: 9, color: "#ffffff", glow: "#ff7ad9", arc: true },
    ],
  },

  tenrou: {
    name: "TENROU ISLAND",
    walk: [GROUND_TOP + 2, GROUND_BOT],
    draw(c, T) {
      bandedSky(c, T.sky[0], T.sky[1], 140);
      drawStars(c, T.stars, 9);
      drawSkyBody(c, T.body);
      // sea
      rect(c, 0, 130, VW, 50, "#2f7fd0");
      for (let y = 132; y < 180; y += 5) for (let x = (y % 10) * 3; x < VW; x += 22) rect(c, x, y, 8, 1, "#5fb0ef");
      // distant island hills
      for (let x = 60; x < 340; x++) {
        const h = 30 + Math.sin((x - 60) / 45) * 14 + Math.sin(x / 9) * 2;
        rect(c, x, 145 - h, 1, h, "#3c8a4c");
      }
      // ---- Giant Tenrou tree ----
      const trunk = "#7a4a2a", trunkD = "#5a321c";
      for (let y = 30; y < 175; y++) {
        const w = 22 + Math.max(0, (y - 120) * 0.6) + Math.max(0, (60 - y) * 0.3);
        rect(c, 200 - w / 2, y, w, 1, trunk);
        rect(c, 200 - w / 2, y, 3, 1, trunkD); rect(c, 200 + w / 2 - 4, y, 4, 1, trunkD);
      }
      for (let y = 40; y < 170; y += 7) rect(c, 194 + Math.sin(y) * 4, y, 2, 5, trunkD);
      // roots
      for (let i = 0; i < 26; i++) { rect(c, 170 - i * 1.5, 160 + i * 0.5, 6, 2, trunkD); rect(c, 224 + i * 1.5, 160 + i * 0.5, 6, 2, trunkD); }
      // branches
      for (let i = 0; i < 40; i++) { rect(c, 195 - i * 1.6, 60 - i * 0.6, 4, 3, trunk); rect(c, 201 + i * 1.6, 56 - i * 0.6, 4, 3, trunk); }
      // canopy
      const leaf = [["#2f7f3e", 0], ["#3fa34d", 2], ["#63c46a", 5]];
      leaf.forEach(([col, o]) => {
        [[200, 8, 46], [140, 22, 34], [260, 18, 36], [100, 36, 22], [300, 34, 24], [170, -8, 30], [235, -6, 30]].forEach(([x, y, rr]) => disc(c, x - o, y - o, rr - o * 2, col));
      });
      // beach
      rect(c, 0, 170, VW, 55, "#f0d9a0");
      for (let y = 174; y < VH; y += 4) for (let x = (y * 7) % 13; x < VW; x += 17) rect(c, x, y, 2, 1, "#d9bd80");
      rect(c, 0, 170, VW, 2, "#fff1c8");
      // palms
      [[40, 172], [360, 172]].forEach(([x, y], i) => {
        for (let k = 0; k < 40; k++) rect(c, x + Math.sin(k / 12) * (i ? -6 : 6), y - k, 4, 1, k % 4 ? "#9a6a3a" : "#7a4a2a");
        const tx = x + (i ? -4 : 6), ty = y - 40;
        [[-16, 4], [16, 4], [-10, -6], [10, -6], [0, -9]].forEach(([dx, dy]) => {
          for (let k = 0; k < 14; k++) rect(c, tx + (dx * k) / 14, ty + (dy * k) / 14 + (k * k) / 40, 3, 2, "#3fa34d");
        });
      });
      // rocks
      [[90, 178, 10], [318, 180, 8], [130, 214, 7]].forEach(([x, y, s]) => { disc(c, x, y, s, "#8a8478"); disc(c, x - 2, y - 2, s - 3, "#a8a294"); });
      return { wins: [], glows: [] };
    },
    signs: [
      { text: "TENROU ISLAND", x: 200, y: 196, size: 5, color: "#ffffff", glow: "#3fa34d", ground: true },
      { text: "TENROU", x: 80, y: 92, size: 9, color: "#ffffff", glow: "#63c46a", arc: true },
    ],
  },
};

// Build a static background canvas for scene + time of day
function buildBackground(sceneId, tod) {
  const T = TIMES[tod];
  const cv = makeCanvas(VW, VH), c = cv.getContext("2d");
  const info = SCENES[sceneId].draw(c, T, tod);
  if (T.tint) { c.globalAlpha = T.tint[1]; rect(c, 0, 0, VW, VH, T.tint[0]); c.globalAlpha = 1; }
  if (T.lights) {
    info.wins.forEach(([x, y, w, h, on]) => { if (on) { rect(c, x, y, w, h, "#ffd27a"); c.globalAlpha = 0.25; rect(c, x - 1, y - 1, w + 2, h + 2, "#ffb347"); c.globalAlpha = 1; } });
    info.glows.forEach(([x, y]) => { c.globalAlpha = 0.18; disc(c, x, y, 12, "#ffd27a"); c.globalAlpha = 1; });
  }
  return cv;
}

// Animated pieces drawn each frame (internal coords)
function drawSceneFx(c, sceneId, tod, t) {
  const T = TIMES[tod];
  if (sceneId === "guild" && tod !== "night") {
    const col = tod === "day" ? "rgba(255,255,255,.85)" : tod === "dusk" ? "rgba(255,170,200,.7)" : "rgba(255,200,180,.75)";
    [[0, 22, 1.2, 0.006], [140, 44, 0.8, 0.004], [260, 14, 1, 0.005]].forEach(([x0, y, s, sp]) => {
      const x = ((x0 + t * sp * 6) % (VW + 80)) - 60;
      cloud(c, x, y, s, col);
    });
  }
  if (T.stars || sceneId === "spirit") {
    for (let i = 0; i < 16; i++) {
      const x = (i * 97) % VW, y = (i * 53) % 130;
      if (Math.sin(t / 300 + i) > 0.6) { rect(c, x, y - 2, 1, 5, "#ffffff"); rect(c, x - 2, y, 5, 1, "#ffffff"); }
    }
  }
  if (sceneId === "spirit") {
    ring(c, 200, 78, 42, 14, "rgba(255,150,230,.8)", t / 2500, 0.03);
    ring(c, 200, 78, 40, 16, "rgba(255,255,255,.5)", -t / 3000 + 1.2, 0.04);
    // floating golden keys
    [[90, 80], [300, 60], [250, 120], [40, 70]].forEach(([x, y], i) => {
      const yy = y + Math.sin(t / 600 + i) * 4;
      rect(c, x, yy, 2, 9, "#ffd23a"); disc(c, x + 1, yy - 2, 3, "#ffd23a"); rect(c, x, yy - 3, 2, 2, "#3b1d78");
      rect(c, x + 2, yy + 6, 3, 1, "#ffd23a"); rect(c, x + 2, yy + 8, 2, 1, "#ffd23a");
    });
  }
  if (sceneId === "tenrou") {
    for (let i = 0; i < 9; i++) {
      const x = (i * 47 + t / 40) % VW, y = 134 + (i * 5) % 40;
      rect(c, x, y, 10, 1, "rgba(255,255,255,.55)");
    }
    // falling leaves
    for (let i = 0; i < 8; i++) {
      const x = (i * 53 + Math.sin(t / 900 + i) * 20 + 100) % VW, y = ((t / 30 + i * 40) % 170);
      rect(c, x, y, 2, 2, "#63c46a");
    }
    // shore foam
    const fy = 168 + Math.sin(t / 500) * 1.5;
    for (let x = 0; x < VW; x += 6) rect(c, x, fy, 4, 2, "rgba(255,255,255,.8)");
  }
  if (sceneId === "guild") {
    // flag wave
    const w = Math.sin(t / 200) > 0 ? 1 : 0;
    rect(c, 215, 2 + w, 2, 6, "#ff8a2b");
  }
}
