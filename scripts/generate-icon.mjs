#!/usr/bin/env node
"use strict";

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, "..", "media", "icon.png");
const SIZE = 128;

const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function roundedRectSdf(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - hw + r;
  const qy = Math.abs(y - cy) - hh + r;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - r;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  }
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function signedTri(px, py, x1, y1, x2, y2, x3, y3) {
  const d1 = (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
  const d2 = (px - x3) * (y2 - y3) - (x2 - x3) * (py - y3);
  const d3 = (px - x1) * (y3 - y1) - (x3 - x1) * (py - y1);
  const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
  const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
  const inside = !(hasNeg && hasPos);
  const edge = Math.min(
    distToSegment(px, py, x1, y1, x2, y2),
    distToSegment(px, py, x2, y2, x3, y3),
    distToSegment(px, py, x3, y3, x1, y1)
  );
  return inside ? -edge : edge;
}

function blend(dst, src, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(dst[0] * (1 - a) + src[0] * a),
    Math.round(dst[1] * (1 - a) + src[1] * a),
    Math.round(dst[2] * (1 - a) + src[2] * a),
    Math.min(255, Math.round(dst[3] + (255 - dst[3]) * a))
  ];
}

function renderIcon() {
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 4));

  // Faceted Ethereum-style diamond geometry (crisp symmetric coordinates)
  const top = [64, 19];
  const left = [32, 66];
  const right = [96, 66];
  const mid = [64, 82];
  const lowLeft = [34, 73];
  const lowRight = [94, 73];
  const lowMid = [64, 89];
  const bot = [64, 111];

  const facets = [
    { pts: [top, left, mid], color: [253, 224, 71] },
    { pts: [top, mid, right], color: [245, 158, 11] },
    { pts: [lowLeft, lowMid, bot], color: [251, 191, 36] },
    { pts: [lowMid, lowRight, bot], color: [217, 119, 6] }
  ];

  const bracketSegs = [
    [19, 52, 13, 64], [13, 64, 19, 76],
    [109, 52, 115, 64], [115, 64, 109, 76]
  ];

  for (let y = 0; y < SIZE; y++) {
    const rowStart = y * (1 + SIZE * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < SIZE; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const dCard = roundedRectSdf(px, py, 64, 64, 58, 58, 24);
      let col = [0, 0, 0, 0];

      if (dCard < 1.5) {
        const cardAlpha = Math.max(0, Math.min(1, 0.75 - dCard));
        const t = y / SIZE;
        // Deep dark-indigo gradient background
        col = [
          Math.round(13 + t * 14),
          Math.round(16 + t * 10),
          Math.round(42 + t * 24),
          Math.round(255 * cardAlpha)
        ];

        // Warm amber top-center radial aura behind diamond
        const aura = Math.hypot(px - 64, py - 58);
        if (aura < 62) {
          const g = Math.pow(1 - aura / 62, 2.1) * 0.28;
          col = blend(col, [245, 158, 11], g * cardAlpha);
        }

        // Indigo-violet subtle rim highlight
        const borderBand = Math.abs(dCard + 2.2);
        if (borderBand < 1.7) {
          const ba = (1 - borderBand / 1.7) * 0.45 * cardAlpha;
          col = blend(col, [129, 140, 248], ba);
        }

        // Side brackets (developer tooling cue)
        let minB = Infinity;
        for (const [x1, y1, x2, y2] of bracketSegs) {
          minB = Math.min(minB, distToSegment(px, py, x1, y1, x2, y2));
        }
        if (minB < 3.6) {
          const ba = Math.max(0, Math.min(1, 2.7 - minB)) * 0.78;
          col = blend(col, [165, 180, 252], ba * cardAlpha);
        }

        // Diamond facets with anti-aliased edges
        for (const f of facets) {
          const [a, b, c] = f.pts;
          const d = signedTri(px, py, a[0], a[1], b[0], b[1], c[0], c[1]);
          if (d < 1.2) {
            const fa = Math.max(0, Math.min(1, 0.75 - d));
            col = blend(col, f.color, fa * cardAlpha);
          }
        }

        // Crisp dark-indigo center seam line for faceted depth
        const seam = Math.min(
          distToSegment(px, py, top[0], top[1], mid[0], mid[1]),
          distToSegment(px, py, lowMid[0], lowMid[1], bot[0], bot[1])
        );
        if (seam < 1.3) {
          const sa = Math.max(0, Math.min(1, 1.0 - seam)) * 0.3;
          col = blend(col, [18, 21, 52], sa * cardAlpha);
        }
      }

      const idx = rowStart + 1 + x * 4;
      raw[idx] = col[0];
      raw[idx + 1] = col[1];
      raw[idx + 2] = col[2];
      raw[idx + 3] = col[3];
    }
  }

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
}

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
const png = renderIcon();
fs.writeFileSync(OUT_PATH, png);
console.log(`Generated ${OUT_PATH} (${png.length} bytes, ${SIZE}x${SIZE} RGBA PNG)`);
