// The World Today - 4 December 2026.
// A program that draws one newspaper-style image summing up the world's
// news of Friday 4 December 2026 and writes it to /output/entry.png.
// Node standard library only. Fully deterministic: no clock, no random
// numbers, no network. Running it twice writes byte-identical PNGs.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// Palette: warm newsprint paper, near-black ink, signal red, deep blue.
const PAPER: [number, number, number] = [246, 241, 231];
const INK: [number, number, number] = [26, 26, 26];
const RED: [number, number, number] = [179, 38, 30];
const BLUE: [number, number, number] = [31, 78, 121];
const WHITE: [number, number, number] = [255, 255, 255];
const LEAD_BG: [number, number, number] = [253, 238, 232];
const RULE: [number, number, number] = [26, 26, 26];

// ---------------------------------------------------------------------------
// Pixel buffer
// ---------------------------------------------------------------------------

const pixels = new Uint8Array(W * H * 3);

function fillRect(
  x: number,
  y: number,
  w: number,
  h: number,
  c: [number, number, number],
): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      pixels[i] = c[0];
      pixels[i + 1] = c[1];
      pixels[i + 2] = c[2];
    }
  }
}

function fillAll(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) {
    pixels[i * 3] = c[0];
    pixels[i * 3 + 1] = c[1];
    pixels[i * 3 + 2] = c[2];
  }
}

// ---------------------------------------------------------------------------
// Hand-drawn 5x7 bitmap font. Each glyph is 7 rows of 5 bits; the most
// significant bit is the leftmost column. Only capitals are needed: the
// whole image is set in uppercase, newspaper style.
// ---------------------------------------------------------------------------

type Glyph = [number, number, number, number, number, number, number];

const FONT: Record<string, Glyph> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8],
  "'": [4, 4, 8, 0, 0, 0, 0],
  "-": [0, 0, 0, 14, 0, 0, 0],
  ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8],
  "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "/": [1, 1, 2, 4, 8, 16, 16],
  "%": [25, 25, 2, 4, 8, 19, 19],
  "+": [0, 4, 4, 14, 4, 4, 0],
  "=": [0, 0, 31, 0, 31, 0, 0],
  '"': [10, 10, 10, 0, 0, 0, 0],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "*": [0, 4, 21, 14, 21, 4, 0],
  "<": [2, 4, 8, 16, 8, 4, 2],
  ">": [8, 4, 2, 1, 2, 4, 8],
  "[": [14, 8, 8, 8, 8, 8, 14],
  "]": [14, 2, 2, 2, 2, 2, 14],
  _: [0, 0, 0, 0, 0, 0, 31],
  $: [4, 15, 20, 14, 5, 30, 4],
  "#": [10, 10, 31, 10, 31, 10, 10],
};

const BLANK: Glyph = [0, 0, 0, 0, 0, 0, 0];

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(
  text: string,
  x: number,
  y: number,
  scale: number,
  c: [number, number, number],
): void {
  let cx = x;
  for (const ch of text) {
    const glyph = FONT[ch] ?? BLANK;
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row];
      for (let col = 0; col < 5; col++) {
        if ((bits >> (4 - col)) & 1) {
          fillRect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(
  text: string,
  y: number,
  scale: number,
  c: [number, number, number],
): void {
  drawText(text, Math.floor((W - textWidth(text, scale)) / 2), y, scale, c);
}

// ---------------------------------------------------------------------------
// Small drawn graphics: a thermometer for the warming lead story.
// ---------------------------------------------------------------------------

function drawThermometer(x: number, y: number, h: number): void {
  // Column and bulb outlines in ink, mercury in red.
  const colW = 26;
  const bulbR = 30;
  const bulbCx = x + Math.floor(colW / 2);
  const bulbCy = y + h - bulbR;
  fillRect(x, y, colW, h - bulbR + 10, INK);
  fillRect(x + 4, y + 4, colW - 8, h - bulbR + 2, RED);
  // Bulb: filled circle, drawn row by row.
  for (let dy = -bulbR; dy <= bulbR; dy++) {
    const half = Math.floor(Math.sqrt(bulbR * bulbR - dy * dy));
    for (let dx = -half; dx <= half; dx++) {
      const px = bulbCx + dx;
      const py = bulbCy + dy;
      if (px >= 0 && px < W && py >= 0 && py < H) {
        const i = (py * W + px) * 3;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const col = dist <= bulbR - 6 ? RED : INK;
        pixels[i] = col[0];
        pixels[i + 1] = col[1];
        pixels[i + 2] = col[2];
      }
    }
  }
  // Tick marks on the column.
  for (let t = 0; t < 4; t++) {
    const ty = y + 14 + t * Math.floor((h - bulbR - 28) / 3);
    fillRect(x + colW, ty, 12, 4, INK);
  }
}

// ---------------------------------------------------------------------------
// PNG encoding: CRC32, chunk writer, zlib deflate of raw scanlines.
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    Buffer.from(pixels.buffer, y * W * 3, W * 3).copy(
      raw,
      y * (1 + W * 3) + 1,
    );
  }
  const idat = deflateSync(raw, { level: 9 });

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Layout: the front page.
// ---------------------------------------------------------------------------

function drawPage(): void {
  fillAll(PAPER);

  // Masthead.
  drawTextCentered("THE WORLD TODAY", 26, 8, INK);
  drawTextCentered("FRIDAY, 4 DECEMBER 2026", 104, 4, RED);
  fillRect(36, 148, W - 72, 4, RULE);
  fillRect(36, 156, W - 72, 2, RULE);

  // ---- Lead story panel ----
  const leadY = 172;
  const leadH = 246;
  fillRect(36, leadY, W - 72, leadH, LEAD_BG);
  fillRect(36, leadY, W - 72, 4, RED);
  fillRect(36, leadY + leadH - 4, W - 72, 4, RED);
  fillRect(36, leadY, 4, leadH, RED);
  fillRect(W - 40, leadY, 4, leadH, RED);
  // Red tag background behind the label.
  fillRect(48, leadY + 12, textWidth("LEAD STORY", 3) + 20, 34, RED);
  drawText("LEAD STORY", 58, leadY + 20, 3, WHITE);

  drawText("STRONGEST EL NINO", 56, leadY + 62, 5, INK);
  drawText("ON RECORD", 56, leadY + 102, 5, RED);

  // Thermometer on the right of the lead panel.
  drawThermometer(884, leadY + 58, 150);
  drawText("+2C", 786, leadY + 108, 5, RED);

  // Lead detail lines.
  drawText("UN: NOVEMBER WAS THE FIRST MONTH EVER", 56, leadY + 158, 2, INK);
  drawText("ABOVE +2C WARMING VS PRE-INDUSTRIAL ERA.", 56, leadY + 178, 2, INK);
  drawText("WMO: STRONGEST EL NINO SINCE 1950; PEAK DUE DEC-JAN.", 56, leadY + 198, 2, INK);
  drawText("DROUGHTS IN THE PACIFIC, STORMS IN CALIFORNIA.", 56, leadY + 218, 2, INK);

  fillRect(36, leadY + leadH + 14, W - 72, 3, RULE);

  // ---- Six more stories ----
  const stories: Array<{ head: string; lines: [string, string] }> = [
    {
      head: "KIM ENDS FIRST STATE VISIT TO CHINA IN 44 YEARS",
      lines: [
        "21-GUN SALUTE IN BEIJING; TEA WITH XI AT ZHONGNANHAI;",
        "TIANJIN TOUR, THEN HOME ON 3 DEC. (KCNA / REUTERS)",
      ],
    },
    {
      head: "RUBIO: UKRAINE WAR COULD 'METASTASIZE'",
      lines: [
        "US SECRETARY OF STATE WARNS AT NATO MEETING IN",
        "BRUSSELS, 2 DEC; ALLIES SPLIT ON DOWNING MISSILES.",
      ],
    },
    {
      head: "NEPAL DECLARES 3,915 FLOOD MISSING DEAD",
      lines: [
        "TOLL FROM AUGUST GLACIER FLOODS NOW 5,366;",
        "623 FOREIGNERS AMONG THE DEAD. (REUTERS / AP, 3 DEC)",
      ],
    },
    {
      head: "UAE QUITS SUDAN PEACE QUAD",
      lines: [
        "ABU DHABI LEAVES US-SAUDI-EGYPT GROUP WITH",
        "IMMEDIATE EFFECT, 2 DEC; CEASEFIRE PLAN LACKED CONSENSUS.",
      ],
    },
    {
      head: "6.8 QUAKE SHAKES SOUTHERN MEXICO",
      lines: [
        "CHIAPAS TREMOR FELT IN MEXICO CITY, 1 DEC;",
        "THIRD BIG PACIFIC QUAKE IN 3 DAYS; NO DEATHS. (USGS)",
      ],
    },
    {
      head: "SCHOOL BUS CRASH KILLS 24 IN MYANMAR",
      lines: [
        "BUS PLUNGES INTO RAVINE NEAR MANDALAY, 29 NOV;",
        "10 STUDENTS AMONG THE DEAD; 14 INJURED. (AP)",
      ],
    },
  ];

  let y = 452;
  stories.forEach((story, idx) => {
    // Number badge.
    fillRect(36, y, 36, 36, idx === 0 ? BLUE : RED);
    drawText(String(idx + 1), 36 + Math.floor((36 - textWidth(String(idx + 1), 3)) / 2), y + 7, 3, WHITE);
    drawText(story.head, 88, y + 6, 3, INK);
    drawText(story.lines[0], 88, y + 32, 2, INK);
    drawText(story.lines[1], 88, y + 50, 2, INK);
    if (idx < stories.length - 1) {
      fillRect(88, y + 70, W - 88 - 36, 1, [180, 172, 158]);
    }
    y += 84;
  });

  // Footer.
  fillRect(36, 968, W - 72, 3, RULE);
  drawTextCentered("SOURCES: WMO, REUTERS, CNN, AP, KCNA, UAE MOFA, USGS", 984, 2, INK);
}

function main(): void {
  drawPage();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
