// Original geometric comparison-scale + price-tag emblem for Unit Price PK.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function drawRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(px - cx) - (hw - r), 0);
  const dy = Math.abs(py - cy) - (hh - r);
  return dx * dx + dy * dy <= r * r;
}

function distToSeg(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function renderIcon(size) {
  const buf = Buffer.alloc((size * 3 + 1) * size);
  const bg = [0x2c, 0x5e, 0x4a];      // botanical green
  const bgLight = [0x36, 0x6f, 0x58]; // subtle soft inner square
  const cream = [0xf5, 0xf3, 0xec];   // warm paper ink
  const mint = [0x9f, 0xc7, 0xb2];    // quiet secondary bar

  const ss = 2; // 2x2 supersampling for crisp edges
  for (let y = 0; y < size; y++) {
    buf[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = (x + (sx + 0.5) / ss) / size;
          const v = (y + (sy + 0.5) / ss) / size;

          let c = bg;
          // Subtle recessed frame for tactile depth
          if (drawRoundedRect(u, v, 0.5, 0.5, 0.40, 0.40, 0.12)) c = bgLight;

          // Two comparison cards/bars with a crisp winning checkmark tag:
          // Left card (champion — taller/brighter pill with horizontal check accent)
          const leftBar = drawRoundedRect(u, v, 0.34, 0.54, 0.105, 0.21, 0.032);
          // Right card (higher cost — shorter muted card)
          const rightBar = drawRoundedRect(u, v, 0.66, 0.60, 0.105, 0.15, 0.032);

          // Floating subtle balance beam linking both items at top
          const beam = distToSeg(u, v, 0.26, 0.27, 0.74, 0.21) < 0.024;
          const pivot = Math.hypot(u - 0.50, v - 0.24) < 0.038;
          // Winning dot above lower/best bar
          const winCheck =
            distToSeg(u, v, 0.295, 0.545, 0.33, 0.585) < 0.022 ||
            distToSeg(u, v, 0.33, 0.585, 0.39, 0.505) < 0.022;
          // Right bar subtle minus/higher line
          const rightCut = drawRoundedRect(u, v, 0.66, 0.60, 0.048, 0.017, 0.012);

          if (beam || pivot) c = cream;
          if (rightBar) c = mint;
          if (rightCut) c = bg;
          if (leftBar) c = cream;
          if (winCheck) c = bg;

          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const off = y * (size * 3 + 1) + 1 + x * 3;
      buf[off] = Math.round(r / (ss * ss));
      buf[off + 1] = Math.round(g / (ss * ss));
      buf[off + 2] = Math.round(b / (ss * ss));
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(size), number(size), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(buf)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  writeFileSync('icons/app-' + n + '.png', renderIcon(n));
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
