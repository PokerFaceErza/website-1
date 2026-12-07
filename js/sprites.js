// ============ Pixel character sprites v2 (original fan pixel art) ============
// Every character is built from small ASCII pixel maps (one letter = one colour),
// layered (back hair → legs → arms → face → clothes → front hair), given a
// shaded "sel-out" outline, tinted for the time of day and cached.

const SPR_W = 36, SPR_H = 44, OX = 8, OY = 8; // canvas size + drawing origin
const FOOT = OY + 33;                          // first canvas row under the feet

function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

// shared colours: skin, skin shade, blush, mouth, eye line, white
const BASE_PAL = { K: "#ffe1c6", k: "#efb592", b: "#ff9eb3", m: "#b84a62", E: "#2a1830", W: "#ffffff" };

function blit(c, rows, x0, y0, pal, flip) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y], n = row.length;
    for (let x = 0; x < n; x++) {
      const col = pal[row[x]];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(OX + x0 + (flip ? n - 1 - x : x), OY + y0 + y, 1, 1);
    }
  }
}
const mirror = (rows) => rows.map((r) => [...r].reverse().join(""));

// ---------- shared body parts ----------
const FACE = [ // starts at row 3
  ".....KKKKKKKKKK.....",
  "....KKKKKKKKKKKK....",
  "...KKKKKKKKKKKKKK...",
  "...KKKKKKKKKKKKKK...",
  "...KKKKKKKKKKKKKK...",
  "...KKEEEKKKKEEEKK...",
  "...KKEWIKKKKEWIKK...",
  "...KKEIIKKKKEIIKK...",
  "...kKbKKKKKKKKbKk...",
  "....kKKKKmmKKKKk....",
  ".....kkKKKKKKkk.....",
  "........kkkk........",
];
const LEGS_L = [
  "......LLL..LLL......",
  "......LLl..lLL......",
  "......QQq..lLL......",
  "......QQq..qQQ......",
  ".....SSSS..qQQ......",
  ".....sSSS..SSSS.....",
  "...........SSSs.....",
];
const LEGS = {
  stand: [
    "......LLL..LLL......",
    "......LLl..lLL......",
    "......LLl..lLL......",
    "......QQq..qQQ......",
    "......QQq..qQQ......",
    ".....SSSS..SSSS.....",
    ".....sSSS..SSSs.....",
  ],
  L: LEGS_L,
  R: mirror(LEGS_L),
};

// ---------- Characters ----------
const CHARACTERS = [
  {
    id: "natsu", name: "Natsu Dragneel", magic: "Fire Dragon Slayer", color: "#ff6a3d", speed: 1.25,
    quote: "I'm all fired up!", fx: "fire",
    look: {
      pal: { H: "#ff8fa8", h: "#d95b7c", j: "#ffc8d4", I: "#5d4a2a", F: "#f7f3ea", f: "#cfc4ae", V: "#2a2333", v: "#4a3e5a", G: "#e8b64a",
             X: "#3a2e40", P: "#efe2c2", p: "#cdb98e", R: "#e0283c", L: "#efe2c2", l: "#cdb98e", Q: "#ffe1c6", q: "#efb592", S: "#7a4a2a", s: "#4e2c16" },
      hair: { y: -4, rows: [
        "......H.....H.......",
        "..H...HH...HH...H...",
        "..HH..HHH.HHHH.HH...",
        "...HHHHHHHHHHHHHH.H.",
        "..HHHHjjHHHHHHHHHHH.",
        ".HHHHjjHHHHHHHjjHHHH",
        "HHHHjHHHHHHHHHHHHHHH",
        ".HHHHHHHHHHHHHHHHHHH",
        "..HHHHHhHHHHHhHHHHH.",
        "..HHhHH.HHHhH.HHhHH.",
        "..HHh.Hh..HHh..HhHH.",
        "..Hh...h...Hh...hHH.",
        "..H..............hH.",
        "..h...............h.",
      ] },
      torso: [
        "..fFFfFFfF..",
        ".FFfFFFfFFF.",
        ".VVGKKKKGFf.",
        ".VVGKKKkGFF.",
        ".VvGKKKkGfF.",
        ".VVGKKKkGFf.",
        ".VvGKKKkGVF.",
        ".VVGKKkkGVf.",
        ".XXXXXXXXXX.",
        ".PPPpPPPpPP.",
        ".PPpPPPPPpP.",
        ".PPPp..pPPP.",
      ],
      arm: ["KK", "KK", "RK", "Kk", "KK", "Kk", "KK", "kk"],
      armR: ["VV", "VV", "Vv", "VV", "GG", "KK", "Kk", "kk"],
    },
  },
  {
    id: "lucy", name: "Lucy Heartfilia", magic: "Celestial Spirit Magic", color: "#ffd34a", speed: 1,
    quote: "Open, Gate of the Lion!", fx: "stars",
    look: {
      pal: { H: "#ffd95a", h: "#e0a52a", j: "#fff3aa", I: "#8a5a2a", T: "#ffffff", t: "#d3d9ea", U: "#3d6fe0", u: "#2a4cae", N: "#6b4428",
             Y: "#ffcf3c", R: "#ff6fa8", L: "#ffe1c6", l: "#efb592", Q: "#a3643a", q: "#6e3e20", S: "#a3643a", s: "#6e3e20" },
      back: { x: 0, y: 1, rows: [
        "....hhhhhhhhhhhh....",
        "...hhhhhhhhhhhhhh...",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhhhhhhhhhhhhhhh..",
        "..hhh..........hhh..",
        "..hh............hh..",
        "..h..............h..",
      ] },
      hair: { y: -2, rows: [
        ".....HHHHHHHH.......",
        "...HHHHHjjHHHHH.UU..",
        "..HHHHjjHHHHHHHHUuUH",
        ".HHHHjHHHHHHHHHHHUHH",
        ".HHHHHHHHHHHHHHHHHHH",
        ".HHHHHHHHHHHHHHHHHHh",
        ".HHHHHHHHHHHHHHHHHHh",
        "..HHHhHHHHHhHHHHHHHh",
        "..HHH.hHH.hHH.HhHH.H",
        "..HH...h...h....HH.h",
        "..HH............HH.h",
        "..HH............HH..",
        "..Hh............hH..",
        "..H..............H..",
      ] },
      torso: [
        "....kKKk....",
        "..TTTTTTTT..",
        ".TTTTUUTTTT.",
        ".TTtTUUTtTT.",
        ".TTTTUUTTTT.",
        "..TTtUUtTT..",
        "..TTTUUTTT..",
        ".NNNNNNNNNN.",
        ".UUUUUUUYUU.",
        ".UuUUuUUYuU.",
        "UUuUUuUUuUUU",
        "UuUUuUUuUUuU",
      ],
      arm: ["TT", "KK", "Kk", "KK", "Kk", "KK", "Kk", "RK"],
      armR: ["TT", "KK", "Kk", "KK", "Kk", "KK", "Kk", "KK"],
    },
  },
  {
    id: "gray", name: "Gray Fullbuster", magic: "Ice-Make Magic", color: "#7fd8ff", speed: 1.1,
    quote: "Ice-Make: Lance!", fx: "ice",
    look: {
      pal: { H: "#243260", h: "#141c3a", j: "#4a64a8", I: "#2a3a6a", C: "#dfe6f2", c: "#8f99ad", M: "#3b5bd6", X: "#5a4636",
             P: "#2e344e", p: "#1c2034", L: "#2e344e", l: "#1c2034", Q: "#2e344e", q: "#1c2034", S: "#1a1c28", s: "#0e0f18" },
      hair: { y: -3, rows: [
        "....H..H...H..H.....",
        "...HH.HHH.HHH.HH.H..",
        "..HHHHHHHHHHHHHHHH..",
        ".HHHjjHHHHHHjjHHHHH.",
        "HHHjjHHHHHHjjHHHHHHH",
        "HHHHHHHHHHHHHHHHHHHH",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHHhHHHHHHhHHHHHH.",
        ".HHHh.HHHhHHH.hHHHH.",
        "..HH..HHh.Hh..hH.HH.",
        "..Hh...Hh..h...h..H.",
        "..H....h..........h.",
        "..h.................",
      ] },
      torso: [
        "....kKKk....",
        "..KKcKKcKK..",
        ".KKKKccKKKk.",
        ".KMMKKCKKKk.",
        ".KMMKCCCKKk.",
        ".KKKKKCKKKk.",
        ".KKKkKKkKKk.",
        ".KKKKKKKKkk.",
        ".XXXXCXXXXX.",
        ".PPPPcPPPPP.",
        ".PPpPcPPpPP.",
        ".PPPp..pPPP.",
      ],
      arm: ["KK", "KK", "Kk", "KK", "Kk", "KK", "Kk", "kk"],
    },
  },
  {
    id: "erza", name: "Erza Scarlet", magic: "Requip: The Knight", color: "#e3263b", speed: 1.05,
    quote: "Requip!", fx: "swords",
    look: {
      pal: { H: "#e3263b", h: "#9c1428", j: "#ff7070", I: "#6b3a2a", A: "#e4eaf3", a: "#a3aec2", X: "#3a5fcf", G: "#e6b84a", U: "#2f4fae", u: "#1f3a8a",
             L: "#ffe1c6", l: "#efb592", Q: "#2c2c3a", q: "#1a1a26", S: "#2c2c3a", s: "#1a1a26" },
      back: { x: 0, y: 0, rows: [
        "....hhhhhhhhhhhh....",
        "...hhhhhhhhhhhhhh...",
        "..hhhhhhhhhhhhhhhh..",
        ".hhhhhhhhhhhhhhhhhh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hHhhhhhhhhhhhhhhHh.",
        ".hhHhhhhhhhhhhhhHhh.",
        "..hhhhhhhhhhhhhhhh..",
        "..hh.hhh.hhhh.hhh...",
        "....h..h....h..h....",
      ] },
      hair: { y: -2, rows: [
        ".....HHHHHHHHH......",
        "...HHHHHjjjHHHHH....",
        "..HHHHjjHHHHHHHHH...",
        ".HHHHjHHHHHHHHHHHH..",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHHHHHHHhHHHHHHHH.",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHhHHHhHHHhHHHhHH.",
        ".HHH.h..h...h..h.HH.",
        ".HHH.............HH.",
        ".HHH.............HH.",
        ".HHh.............hH.",
        ".HHh.............hH.",
        ".HHh.............hH.",
        "..Hh.............hH.",
        "..Hh.............hH.",
        "..HH.............HH.",
        "..HH.............HH.",
        "..Hh.............hH.",
        "..H...............H.",
      ] },
      torso: [
        "....kKKk....",
        ".AAAAAAAAAa.",
        ".AAAAXXAAAa.",
        ".AAAXXXXAAa.",
        ".AAAAXXAAAa.",
        ".AAAAXXAAaa.",
        "..AAAXXAaa..",
        "..GGGGGGGG..",
        ".UUUUUUUUUU.",
        ".UuUUuUUuUU.",
        "UUuUUuUUuUUU",
        "UuUUuUUuUUuU",
      ],
      arm: ["AA", "aA", "Aa", "KK", "Kk", "AA", "aA", "KK"],
    },
  },
  {
    id: "jellal", name: "Jellal Fernandes", magic: "Heavenly Body Magic", color: "#4a7dff", speed: 1.05,
    quote: "Meteor!", fx: "meteor",
    look: {
      pal: { H: "#3f6fe0", h: "#2a4dae", j: "#8aaaff", I: "#5a3e2e", T: "#d1232a", C: "#262a52", c: "#14162e", G: "#d8b04a", Z: "#ece6d6", z: "#bcb5a3",
             D: "#3a3550", d: "#25213a", L: "#2a2a40", l: "#1c1c2e", Q: "#2a2a40", q: "#1c1c2e", S: "#15151f", s: "#0c0c14" },
      back: { x: 2, y: 15, rows: [
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        ".cccccccccccccc.",
        "cccccccccccccccc",
        "cccccccccccccccc",
        "cccccccccccccccc",
        "cccccccccccccccc",
        "cccccccccccccccc",
        "cccccccccccccccc",
        "GGGGGGGGGGGGGGGG",
      ] },
      hair: { y: -2, rows: [
        "......H..H..H.......",
        "....HHHHHHHHHHH.....",
        "...HHHjjHHHHHHHH....",
        "..HHHjHHHHHHHHHHHH..",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHHHHHhHHHHHHHHHH.",
        "..HHHHHh.hHHHHHhHH..",
        "..HHHh...hHHh..hHH..",
        "..HH......Hh....HH..",
        "..Hh.............H..",
        "..h..............h..",
      ] },
      over: { x: 3, y: 6, rows: ["TT.", ".T.", ".T.", "...", "...", ".T.", "TT.", "T.."] },
      torso: [
        "...ZZZZZZ...",
        ".CZZzZZzZZC.",
        ".CCzZZZZzCC.",
        ".CCCGDDGCCC.",
        ".CcCGDDGCcC.",
        ".CCCGDDGCCC.",
        ".CcCGDDGCcC.",
        ".CCCGddGCCC.",
        ".CcCGDDGCcC.",
        ".CCCGDDGCCC.",
        "CCcCGDDGCcCC",
        "CcCCGddGCCcC",
      ],
      arm: ["CC", "CC", "Cc", "CC", "Cc", "GG", "KK", "kk"],
    },
  },
  {
    id: "wendy", name: "Wendy Marvell", magic: "Sky Dragon Slayer", color: "#6fe3c8", speed: 0.95,
    quote: "Sky Dragon's Roar!", fx: "wind",
    look: {
      pal: { H: "#2f5bd0", h: "#1d3a8e", j: "#7a9cff", I: "#6b4a2b", Y: "#ffd84a", T: "#4fc6b8", t: "#2f9a8e", Z: "#ffffff", z: "#d6dde8",
             L: "#ffe1c6", l: "#efb592", Q: "#ffe1c6", q: "#efb592", S: "#ef7fa0", s: "#c75a7d" },
      back: { x: 0, y: 0, rows: [
        "....hhhhhhhhhhhh....",
        "...hhhhhhhhhhhhhh...",
        "..hhhhhhhhhhhhhhhh..",
        ".hhhhhhhhhhhhhhhhhh.",
        "hhhhhhhhhhhhhhhhhhhh",
        "hHhhhhhhhhhhhhhhhhHh",
        "hHhhhhhhhhhhhhhhhhHh",
        "hHhhhhhhhhhhhhhhhhHh",
        "hHhhhhhhhhhhhhhhhhHh",
        "hHhhhhhhhhhhhhhhhhHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        "hHh..............hHh",
        ".Hh..............hH.",
        ".hh..............hh.",
        "..h..............h..",
      ] },
      hair: { y: -2, rows: [
        ".....HHHHHHHHH......",
        "...HHHHHjjHHHHHH....",
        "..HHHHjjHHHHHHHHH...",
        ".HHHHjHHHHHHHHHHHH..",
        "YYHHHHHHHHHHHHHHHHYY",
        "YHHHHHHHHHHHHHHHHHHY",
        ".HHHHHHHHHHHHHHHHHH.",
        ".HHHhHHHHhHHHHhHHHH.",
        "..HHHhHH.hHH.hHHHH..",
        "..HH..h...h...h.HH..",
        "..HH............HH..",
        "..Hh............hH..",
        "..Hh............hH..",
        "..H..............H..",
      ] },
      torso: [
        "....kKKk....",
        "..TTTZZTTT..",
        ".TTTZYYZTTT.",
        ".TTTTZZTTtT.",
        "..TTTTTTtt..",
        "..TTTTTTTt..",
        "..TTTTTTtt..",
        "..ZZZZZZZZ..",
        ".ZZzZZzZZzZ.",
        ".ZZZZzZZZZZ.",
        "ZzZZZZzZZZzZ",
        "TTTTTTTTTTTT",
      ],
      arm: ["ZZ", "Zz", "KK", "Kk", "KK", "Kk", "KK", "kk"],
    },
  },
  {
    id: "happy", name: "Happy", magic: "Aera (Wings)", color: "#5bb8ff", speed: 1.15, cat: true, canFly: true,
    quote: "Aye sir!", fx: "fish",
    look: {
      pal: { B: "#5bb8ff", d: "#3a8ad0", j: "#9ad6ff", N: "#ff6f9a", G: "#3fae5a", g: "#27803e" },
      body: [
        ".BB..........BB.",
        ".BdB........BdB.",
        ".BddBBBBBBBBddB.",
        "BBBBBBBBBBBBBBBB",
        "BBBjjBBBBBBBBBBB",
        "BBBBBBBBBBBBBBBB",
        "BBBEEEBBBBEEEBBB",
        "BBBWEEBBBBWEEBBB",
        "BBBEEEBBBBEEEBBB",
        "dBBBBWWWWWWBBBBd",
        "dBBBWWWNNWWWBBBd",
        ".dBBWWWWWWWWBBd.",
        "..dBBWWmmWWBBd..",
        "...ddBBBBBBdd...",
        "....BBWWWWBB..W.",
        "...gGBWWWWBBB.B.",
        "...GGGWWWWBBBB..",
        "...GgGWWWWWBB...",
        "....BBWWWWBBB...",
        ".....BBBBBB.....",
      ],
      feet: "B",
    },
  },
  {
    id: "carla", name: "Carla", magic: "Aera (Wings)", color: "#ff8fb6", speed: 1.05, cat: true, canFly: true,
    quote: "Honestly, you tomcat!", fx: "sparkle",
    look: {
      pal: { B: "#fbf8f4", d: "#d2c8bd", n: "#ffb3c8", N: "#ff7aa8", P: "#ff8fb6", p: "#d95a88", Z: "#ffffff", R: "#e23b5a", r: "#a81d3a" },
      body: [
        ".BB..........BB.",
        ".BnB........BnB.",
        ".BnnBBBBBBBBnnB.",
        "BBBBBBBBBBBBBBBB",
        "BBBBBBBBBBBBBBBB",
        "BBBBBBBBBBBBBBBB",
        "BBBEEEBBBBEEEBBB",
        "BBBWEEBBBBWEEBBB",
        "BBBEEEBBBBEEEBBB",
        "dBBBBBBBBBBBBBBd",
        "dBBBBBBNNBBBBBBd",
        ".dBBBBBBBBBBBBd.",
        "..dBBBBmmBBBBd..",
        "...ddBBBBBBdd...",
        "....PZZZZZZP..B.",
        "...PPPZZZZPPPRBR",
        "...PpPPPPPPpPrRr",
        "..PPPpPPPPpPPP..",
        "..PpPPpPPpPPpP..",
        "....dBB..BBd....",
      ],
      feet: "B",
    },
  },
];

const CAT_FEET = {
  stand: "....BBB..BBB....",
  L: ".........BBB....",
  R: "....BBB.........",
  fly: ".....BB..BB.....",
};
const WING_UP = ["W.......", "WW......", "WWW.....", ".WWWW...", "..wWWWWW", "....wwWW"];
const WING_DN = ["....wwWW", "..wWWWWW", ".WWWW...", "WWW.....", "WW......", "W......."];
const WING_PAL = { W: "#ffffff", w: "#c8d4ea" };

// ---------- drawing ----------
function closeEyes(c, pal, spots, w, happy) {
  spots.forEach(([x, y]) => {
    c.fillStyle = pal.K || pal.B; c.fillRect(OX + x, OY + y, w, 3);
    c.fillStyle = BASE_PAL.E;
    if (happy) { c.fillRect(OX + x + (w > 2 ? 1 : 0), OY + y, w > 2 ? 1 : 2, 1); c.fillRect(OX + x, OY + y + 1, 1, 1); c.fillRect(OX + x + w - 1, OY + y + 1, 1, 1); }
    else c.fillRect(OX + x, OY + y + 2, w, 1);
  });
}

function drawHuman(c, ch, o) {
  const L = ch.look, pal = L._pal || (L._pal = Object.assign({}, BASE_PAL, L.pal));
  const dy = o.dy || 0, sw = o.pose === "L" ? 1 : o.pose === "R" ? -1 : 0;
  if (L.back) blit(c, L.back.rows, L.back.x, L.back.y + dy, pal);
  blit(c, LEGS[o.pose] || LEGS.stand, 0, 26, pal);
  blit(c, L.arm, 3, 15 + dy + sw, pal);
  blit(c, L.armR || L.arm, 15, 15 + dy - sw, pal, true);
  blit(c, FACE, 0, 3 + dy, pal);
  if (o.blink || o.happy) closeEyes(c, pal, [[5, 8 + dy], [12, 8 + dy]], 3, o.happy);
  blit(c, L.torso, 4, 14 + dy, pal);
  blit(c, L.hair.rows, 0, L.hair.y + dy, pal);
  if (L.over) blit(c, L.over.rows, L.over.x, L.over.y + dy, pal);
}

function drawCat(c, ch, o) {
  const L = ch.look, pal = L._pal || (L._pal = Object.assign({}, BASE_PAL, L.pal));
  const dy = o.dy || 0;
  if (o.fly) {
    const w = o.flap ? WING_DN : WING_UP, wy = (o.flap ? 26 : 21) + dy;
    blit(c, w, -2, wy, WING_PAL);
    blit(c, w, 14, wy, WING_PAL, true);
  }
  blit(c, [CAT_FEET[o.fly ? "fly" : o.pose] || CAT_FEET.stand], 2, 32, pal);
  blit(c, L.body, 2, 12 + dy, pal);
  if (o.blink || o.happy) closeEyes(c, pal, [[5, 18 + dy], [12, 18 + dy]], 3, o.happy);
}

// shaded outline: each edge pixel takes a deep, purple-shifted shade of the pixel it touches
function finishSprite(raw, amb) {
  const w = raw.width, h = raw.height, rc = raw.getContext("2d");
  const src = rc.getImageData(0, 0, w, h), d = src.data, out = new ImageData(w, h), o = out.data;
  o.set(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3]) continue;
    let best = -1, bl = 1e9;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = (yy * w + xx) * 4;
      if (!d[j + 3]) continue;
      const l = d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11;
      if (l < bl) { bl = l; best = j; }
    }
    if (best < 0) continue;
    o[i] = d[best] * 0.26 + 16; o[i + 1] = d[best + 1] * 0.2 + 8; o[i + 2] = d[best + 2] * 0.28 + 30; o[i + 3] = 255;
  }
  if (amb && (amb[0] !== 1 || amb[1] !== 1 || amb[2] !== 1)) {
    for (let i = 0; i < o.length; i += 4) { o[i] *= amb[0]; o[i + 1] *= amb[1]; o[i + 2] *= amb[2]; }
  }
  const s = makeCanvas(w, h);
  s.getContext("2d").putImageData(out, 0, 0);
  return s;
}

// ---------- cache ----------
const spriteCache = new Map();
// o: { pose: "stand"|"L"|"R", dy, blink, happy, fly, flap, amb:[r,g,b] }
function getSprite(ch, o = {}) {
  const amb = o.amb || [1, 1, 1];
  const key = `${ch.id}|${o.pose || "stand"}|${o.dy || 0}|${o.blink ? 1 : 0}|${o.happy ? 1 : 0}|${o.fly ? 1 : 0}|${o.flap ? 1 : 0}|${amb.join(",")}`;
  let s = spriteCache.get(key);
  if (s) return s;
  const raw = makeCanvas(SPR_W, SPR_H), rc = raw.getContext("2d");
  if (ch.cat) drawCat(rc, ch, o); else drawHuman(rc, ch, o);
  s = finishSprite(raw, amb);
  spriteCache.set(key, s);
  return s;
}

// Head-only icon for roster buttons
function makeIcon(ch, size = 44) {
  const s = getSprite(ch, {});
  const c = makeCanvas(size, size), x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  const crop = ch.cat ? { sx: OX + 1, sy: OY + 11, sw: 18, sh: 18 } : { sx: OX - 1, sy: OY - 4, sw: 22, sh: 22 };
  x.drawImage(s, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, size, size);
  return c;
}
