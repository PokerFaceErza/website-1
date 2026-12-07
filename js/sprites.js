// ============ Pixel character sprites (original fan pixel art) ============
// Each sprite is drawn into a small offscreen canvas, outlined, then cached.

const SPR_W = 26, SPR_H = 30, OX = 6, OY = 3; // canvas size + drawing origin

function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(OX + x, OY + y, w, h); }

const SKIN = "#ffd9b8", SKIN_D = "#f0b896", EYE = "#1b1030";

function drawHead(c, o) {
  const H = o.hair, HD = o.hairDark;
  // long hair behind
  if (o.long) px(c, 2, 4, 10, o.longLen || 11, HD);
  if (o.twin) { px(c, -1, 6, 3, 11, H); px(c, 12, 6, 3, 11, H); px(c, -1, 6, 3, 1, o.tie || "#ffffff"); px(c, 12, 6, 3, 1, o.tie || "#ffffff"); }
  if (o.pony) { px(c, 12, 3, 2, 8, H); px(c, 13, 5, 2, 5, HD); px(c, 11, 2, 3, 2, o.ribbon); }
  // face
  px(c, 3, 3, 8, 9, o.skin || SKIN);
  px(c, 3, 11, 8, 1, SKIN_D);
  // hair top
  px(c, 2, 1, 10, 3, H);
  px(c, 3, 0, 8, 1, H);
  px(c, 2, 4, 1, o.sideLen || 5, H);
  px(c, 11, 4, 1, o.sideLen || 5, H);
  px(c, 3, 4, 8, 1, H);
  [3, 5, 8, 10].forEach((x) => px(c, x, 5, 1, 1, H));
  if (o.spiky) {
    [[2, -1], [5, -2], [8, -1], [11, -1], [1, 2], [12, 2]].forEach(([x, y]) => px(c, x, y, 2, 2, H));
    px(c, 6, 5, 1, 2, H);
  }
  if (o.part) px(c, 7, 4, 1, 3, H);
  px(c, 3, 1, 3, 1, HD);
  // eyes
  px(c, 4, 7, 2, 3, EYE); px(c, 8, 7, 2, 3, EYE);
  px(c, 4, 7, 1, 1, "#ffffff"); px(c, 8, 7, 1, 1, "#ffffff");
  px(c, 5, 9, 1, 1, o.eye || "#6b4a2b"); px(c, 9, 9, 1, 1, o.eye || "#6b4a2b");
  // blush + mouth
  px(c, 3, 10, 1, 1, "#ff9db0"); px(c, 10, 10, 1, 1, "#ff9db0");
  px(c, 6, 11, 2, 1, "#c0566a");
}

function drawHuman(c, o, f) {
  const d = [0, 1, 0, -1][f % 4];
  const legs = o.legs || SKIN, shoes = o.shoes || "#3a2a20";
  // legs + shoes
  px(c, 4 + d, 19, 2, 3, legs); px(c, 8 - d, 19, 2, 3, legs);
  px(c, 3 + d, 22, 3, 2, shoes); px(c, 8 - d, 22, 3, 2, shoes);
  // cloak behind
  if (o.cloak) { px(c, 1, 12, 12, 11, o.cloak); px(c, 1, 22, 12, 1, o.trim); px(c, 1, 12, 1, 11, o.trim); px(c, 12, 12, 1, 11, o.trim); }
  // arms
  const sw = f % 2 ? 1 : 0;
  px(c, 2, 12 + sw, 2, 5, o.sleeve || o.top); px(c, 10, 12 + (1 - sw), 2, 5, o.sleeve || o.top);
  px(c, 2, 17 + sw, 2, 1, SKIN); px(c, 10, 17 + (1 - sw), 2, 1, SKIN);
  // torso
  px(c, 4, 12, 6, 6, o.top);
  // bottom
  if (o.skirt) { px(c, 3, 17, 8, 3, o.skirt); px(c, 3, 19, 8, 1, o.hem || o.skirt); }
  else px(c, 4, 17, 6, 3, o.pants || legs);
  if (o.extra) o.extra(c, f);
  drawHead(c, o);
  if (o.face) o.face(c, f);
}

function drawCat(c, o, f, flying, t) {
  const B = o.body, D = o.dark;
  const y0 = 10;
  // wings
  if (flying) {
    const flap = Math.floor(t / 120) % 2;
    const wy = y0 + 3 - flap * 2;
    px(c, -5, wy, 5, 3, "#ffffff"); px(c, -6, wy + 1 - flap, 2, 2, "#ffffff"); px(c, -5, wy + 2, 5, 1, "#cfdcef");
    px(c, 12, wy, 5, 3, "#ffffff"); px(c, 16, wy + 1 - flap, 2, 2, "#ffffff"); px(c, 12, wy + 2, 5, 1, "#cfdcef");
  }
  // tail
  px(c, 10, y0 + 9, 3, 1, B); px(c, 12, y0 + 7, 1, 3, B); px(c, 12, y0 + 7, 1, 1, o.tailTip || B);
  // feet
  const d = flying ? 0 : [0, 1, 0, -1][f % 4];
  px(c, 3 + d, y0 + 13, 2, 1, B); px(c, 7 - d, y0 + 13, 2, 1, B);
  // body
  px(c, 3, y0 + 8, 7, 5, o.dress || B);
  if (!o.dress) px(c, 4, y0 + 9, 5, 4, o.belly);
  if (o.dress) { px(c, 2, y0 + 11, 9, 2, o.dress); px(c, 2, y0 + 12, 9, 1, o.dressDark); px(c, 5, y0 + 8, 3, 1, "#ffffff"); }
  // bag
  if (o.bag) { px(c, 1, y0 + 9, 3, 3, o.bag); px(c, 3, y0 + 8, 1, 2, o.bag); }
  // ears
  px(c, 1, y0 - 2, 3, 3, B); px(c, 9, y0 - 2, 3, 3, B);
  px(c, 2, y0 - 1, 1, 2, o.ear); px(c, 10, y0 - 1, 1, 2, o.ear);
  // head
  px(c, 0, y0, 13, 8, B); px(c, 1, y0 - 1, 11, 1, B);
  px(c, 0, y0 + 7, 13, 1, D);
  // muzzle
  px(c, 4, y0 + 4, 5, 3, o.belly);
  px(c, 6, y0 + 4, 1, 1, o.nose);
  // eyes
  px(c, 3, y0 + 2, 2, 3, EYE); px(c, 8, y0 + 2, 2, 3, EYE);
  px(c, 3, y0 + 2, 1, 1, "#fff"); px(c, 8, y0 + 2, 1, 1, "#fff");
  if (o.bow) { px(c, 9, y0 - 3, 4, 2, o.bow); px(c, 10, y0 - 2, 2, 1, "#a01d3a"); }
  // whiskers
  px(c, -1, y0 + 5, 2, 1, D); px(c, 12, y0 + 5, 2, 1, D);
}

// ---------- Character definitions ----------
const CHARACTERS = [
  {
    id: "natsu", name: "Natsu Dragneel", magic: "Fire Dragon Slayer", color: "#ff6a3d", speed: 1.25,
    quote: "I'm all fired up!", fx: "fire",
    look: {
      hair: "#ff8db0", hairDark: "#d9607f", spiky: true, top: "#2a2233", sleeve: SKIN,
      pants: "#efe3c8", legs: "#efe3c8", shoes: "#4a3022",
      extra(c) {
        px(c, 6, 12, 2, 6, SKIN); px(c, 4, 12, 1, 6, "#e8b64c"); px(c, 9, 12, 1, 6, "#e8b64c");
        px(c, 4, 17, 6, 1, "#2a2233");
      },
      face(c) { // scarf
        px(c, 3, 11, 8, 2, "#f6f2ea"); px(c, 4, 11, 1, 1, "#cfc6b4"); px(c, 6, 12, 1, 1, "#cfc6b4"); px(c, 8, 11, 1, 1, "#cfc6b4");
        px(c, 10, 12, 2, 4, "#f6f2ea"); px(c, 11, 13, 1, 1, "#cfc6b4");
      },
    },
  },
  {
    id: "lucy", name: "Lucy Heartfilia", magic: "Celestial Spirit Magic", color: "#ffd34a", speed: 1,
    quote: "Open, Gate of the Lion!", fx: "stars",
    look: {
      hair: "#ffd84a", hairDark: "#e0ae2a", pony: true, ribbon: "#3d7cff", top: "#ffffff", sleeve: "#ffffff",
      skirt: "#3d63c9", hem: "#2b4a9e", legs: SKIN, shoes: "#7a4a2a", eye: "#7a4a2a",
      extra(c) { px(c, 6, 12, 2, 5, "#3d7cff"); px(c, 3, 17, 8, 1, "#e2b13c"); px(c, 10, 18, 1, 2, "#ffcf3c"); px(c, 3, 20, 3, 2, "#7a4a2a"); px(c, 8, 20, 3, 2, "#7a4a2a"); },
    },
  },
  {
    id: "gray", name: "Gray Fullbuster", magic: "Ice-Make Magic", color: "#7fd8ff", speed: 1.1,
    quote: "Ice-Make: Lance!", fx: "ice",
    look: {
      hair: "#1f2a44", hairDark: "#121a2e", spiky: true, top: SKIN, sleeve: SKIN,
      pants: "#2a2f45", legs: "#2a2f45", shoes: "#151826", eye: "#1f2a44",
      extra(c) { px(c, 7, 12, 1, 3, "#c0c8d8"); px(c, 6, 15, 3, 1, "#c0c8d8"); px(c, 4, 13, 2, 2, "#3b5bd6"); px(c, 4, 17, 6, 1, "#8f97ab"); px(c, 6, 12, 2, 1, SKIN_D); },
    },
  },
  {
    id: "erza", name: "Erza Scarlet", magic: "Requip: The Knight", color: "#e3263b", speed: 1.05,
    quote: "Requip!", fx: "swords",
    look: {
      hair: "#e3263b", hairDark: "#a8162a", long: true, longLen: 13, top: "#d6dbe3", sleeve: "#b8c0cc",
      skirt: "#2f4fae", hem: "#22398a", legs: "#3a3a48", shoes: "#2a2a36", eye: "#6b3a2a",
      extra(c) { px(c, 6, 13, 2, 4, "#4a6fd1"); px(c, 5, 14, 4, 1, "#4a6fd1"); px(c, 1, 11, 3, 2, "#9aa3b2"); px(c, 10, 11, 3, 2, "#9aa3b2"); px(c, 4, 12, 6, 1, "#eef1f5"); },
    },
  },
  {
    id: "jellal", name: "Jellal Fernandes", magic: "Heavenly Body Magic", color: "#4a7dff", speed: 1.05,
    quote: "Meteor!", fx: "meteor",
    look: {
      hair: "#3f6fe0", hairDark: "#2a4fae", part: true, top: "#2b2f52", sleeve: "#20243f",
      pants: "#1a1d33", legs: "#1a1d33", shoes: "#111326", eye: "#3a2a2a",
      cloak: "#20243f", trim: "#d8b04a",
      extra(c) { px(c, 4, 12, 6, 1, "#e8e2d2"); px(c, 6, 13, 2, 5, "#e8e2d2"); },
      face(c) { px(c, 10, 5, 1, 6, "#d1232a"); px(c, 9, 6, 1, 1, "#d1232a"); px(c, 9, 10, 1, 1, "#d1232a"); },
    },
  },
  {
    id: "wendy", name: "Wendy Marvell", magic: "Sky Dragon Slayer", color: "#6fe3c8", speed: 0.95,
    quote: "Sky Dragon's Roar!", fx: "wind",
    look: {
      hair: "#2d56c8", hairDark: "#1f3d94", twin: true, tie: "#ffd84a", top: "#7fd1c9", sleeve: "#ffffff",
      skirt: "#ffffff", hem: "#4aa8a0", legs: SKIN, shoes: "#d86a8a", eye: "#6b4a2b", sideLen: 7,
      extra(c) { px(c, 4, 12, 6, 1, "#4aa8a0"); px(c, 6, 14, 2, 1, "#ffd84a"); },
    },
  },
  {
    id: "happy", name: "Happy", magic: "Aera (Wings)", color: "#5bb8ff", speed: 1.15, cat: true, canFly: true,
    quote: "Aye sir!", fx: "fish",
    look: { body: "#5bb8ff", dark: "#3a8fd6", belly: "#ffffff", ear: "#3a8fd6", nose: "#ff7aa8", bag: "#3fae5a", tailTip: "#ffffff" },
  },
  {
    id: "carla", name: "Carla", magic: "Aera (Wings)", color: "#ff8fb6", speed: 1.05, cat: true, canFly: true,
    quote: "Honestly, you tomcat!", fx: "sparkle",
    look: { body: "#fbf8f4", dark: "#d9d2c8", belly: "#ffffff", ear: "#ffb3c8", nose: "#ff7aa8", dress: "#ff8fb6", dressDark: "#e0618f", bow: "#e23b5a", tailTip: "#fbf8f4" },
  },
];

// ---------- Sprite cache with outline ----------
const spriteCache = new Map();
function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

function getSprite(ch, frame, flying, t) {
  const flap = ch.cat && flying ? Math.floor(t / 120) % 2 : 0;
  const key = `${ch.id}|${frame}|${flying ? 1 : 0}|${flap}`;
  let s = spriteCache.get(key);
  if (s) return s;
  const raw = makeCanvas(SPR_W, SPR_H), rc = raw.getContext("2d");
  if (ch.cat) drawCat(rc, ch.look, frame, flying, t);
  else drawHuman(rc, ch.look, frame);
  // outline
  const sil = makeCanvas(SPR_W, SPR_H), sc = sil.getContext("2d");
  sc.drawImage(raw, 0, 0);
  sc.globalCompositeOperation = "source-in";
  sc.fillStyle = "#1a0f2e"; sc.fillRect(0, 0, SPR_W, SPR_H);
  s = makeCanvas(SPR_W, SPR_H);
  const out = s.getContext("2d");
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => out.drawImage(sil, dx, dy));
  out.drawImage(raw, 0, 0);
  spriteCache.set(key, s);
  return s;
}

// Head-only icon for roster buttons
function makeIcon(ch, size = 44) {
  const s = getSprite(ch, 0, false, 0);
  const c = makeCanvas(size, size), x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  const crop = ch.cat ? { sx: 3, sy: 9, sw: 20, sh: 20 } : { sx: 4, sy: 0, sw: 18, sh: 18 };
  x.drawImage(s, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, size, size);
  return c;
}
