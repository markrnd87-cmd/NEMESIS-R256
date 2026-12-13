import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC_IMAGE = 'public/assets/aistudio/1796970493065_ccdd803a.jpg';
const OUT_DIR = 'public/assets/sprites';
const CONTACT_SHEET = '.playwright-cli/sprite-contact-sheet.png';
const W = 2720;
const H = 1530;

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync('.playwright-cli', { recursive: true });

const srcBuf = execFileSync(
  'convert',
  [SRC_IMAGE, '-depth', '8', 'rgba:-'],
  { maxBuffer: 64 * 1024 * 1024 }
);

if (srcBuf.length !== W * H * 4) {
  throw new Error(`Unexpected decoded size: ${srcBuf.length}`);
}

const PARTS = [
  // Row 1: Hair & Headband (01..11)
  [1, 826, 232, 1034, 418, [[825, 235, 852, 262]]],
  [2, 1066, 254, 1241, 418, [[1056, 235, 1090, 261]]],
  [3, 1280, 276, 1406, 386, []],
  [4, 1452, 253, 1564, 412, [[1440, 235, 1472, 260]]],
  [5, 1623, 253, 1740, 410, []],
  [6, 1800, 257, 1854, 407, []],
  [7, 1952, 261, 2003, 406, []],
  [8, 2088, 244, 2250, 307, []],
  [9, 2108, 355, 2230, 413, []],
  [10, 2296, 284, 2464, 367, []],
  [11, 2511, 265, 2630, 400, []],

  // Row 2: Face & 7-Layer Jelly Eyes (12..24)
  [12, 845, 533, 974, 682, [[825, 533, 852, 562]]],
  [13, 1021, 554, 1154, 675, []],
  [14, 1208, 576, 1323, 653, []],
  [15, 1372, 560, 1432, 586, []],
  [16, 1445, 560, 1504, 586, []],
  [17, 1547, 563, 1663, 635, []],
  [18, 1701, 569, 1799, 632, []],
  [19, 1842, 564, 1913, 636, []],
  [20, 1966, 566, 2050, 634, []],
  [21, 2125, 563, 2242, 635, []],
  [22, 2279, 569, 2377, 632, []],
  [23, 2410, 564, 2481, 636, []],
  [24, 2534, 566, 2618, 634, []],

  // Row 3: 5-Layer AIUEO Mouth (25..29)
  [25, 890, 785, 982, 846, []],
  [26, 1121, 792, 1218, 843, []],
  [27, 1379, 786, 1425, 842, []],
  [28, 1588, 786, 1680, 844, []],
  [29, 1843, 782, 1893, 846, []],

  // Row 4: Clothing & Cape Layers (30..36)
  [30, 835, 966, 1032, 1103, []],
  [31, 1071, 972, 1284, 1089, []],
  [32, 1317, 945, 1579, 1118, [[1316, 942, 1351, 966]]],
  [33, 1613, 945, 1885, 1119, [[1612, 942, 1647, 966]]],
  [34, 1918, 945, 2188, 1128, [[1918, 942, 1953, 966]]],
  [35, 2242, 945, 2404, 1124, []],
  [36, 2473, 954, 2630, 1091, []],

  // Row 5: Limbs, Hands & Tetrahedron Effect (37..48)
  [37, 840, 1255, 935, 1404, []],
  [38, 992, 1255, 1087, 1404, []],
  [39, 1115, 1256, 1224, 1417, []],
  [40, 1268, 1256, 1377, 1417, []],
  [41, 1403, 1236, 1604, 1419, [[1390, 1233, 1418, 1257]]],
  [42, 1632, 1269, 1755, 1407, []],
  [43, 1773, 1269, 1882, 1407, []],
  [44, 1928, 1276, 1996, 1402, []],
  [45, 2036, 1276, 2103, 1402, []],
  [46, 2148, 1271, 2249, 1409, []],
  [47, 2272, 1271, 2373, 1409, []],
  [48, 2436, 1235, 2642, 1416, [[2428, 1232, 2468, 1262]]],
];

function isMasked(ax, ay, masks) {
  for (const [mx0, my0, mx1, my1] of masks) {
    if (ax >= mx0 && ax <= mx1 && ay >= my0 && ay <= my1) return true;
  }
  return false;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function removeTinyIslands(cw, ch, rgba, minArea = 60) {
  const vis = new Uint8Array(cw * ch);
  const qx = new Int32Array(cw * ch);
  const qy = new Int32Array(cw * ch);
  for (let sy = 0; sy < ch; sy++) {
    for (let sx = 0; sx < cw; sx++) {
      const si = sy * cw + sx;
      if (rgba[si * 4 + 3] <= 12 || vis[si]) continue;
      let head = 0, tail = 0;
      qx[tail] = sx; qy[tail] = sy; tail++; vis[si] = 1;
      const pixels = [];
      while (head < tail) {
        const cx = qx[head], cy = qy[head]; head++;
        pixels.push(cy * cw + cx);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx, ny = cy + dy;
            if (nx >= 0 && nx < cw && ny >= 0 && ny < ch) {
              const ni = ny * cw + nx;
              if (!vis[ni] && rgba[ni * 4 + 3] > 12) {
                vis[ni] = 1; qx[tail] = nx; qy[tail] = ny; tail++;
              }
            }
          }
        }
      }
      if (pixels.length < minArea) {
        for (const pi of pixels) {
          rgba[pi * 4 + 3] = 0;
        }
      }
    }
  }
}

function extractPart(id, x0, y0, x1, y1, masks) {
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const rgba = Buffer.alloc(cw * ch * 4);

  // Clean synthetic dual jelly specular highlights anchored to exact sprite positions (20, 24)
  // Eliminates any background paper grid box while keeping authentic anime dual-orb sparkle
  if (id === 20 || id === 24) {
    const orbs = id === 20
      ? [{ cx: 19, cy: 21, r: 12, color: [255, 255, 255] }, { cx: 66, cy: 50, r: 9, color: [255, 246, 200] }]
      : [{ cx: 19, cy: 21, r: 12, color: [255, 255, 255] }, { cx: 66, cy: 50, r: 9, color: [255, 246, 200] }];
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const di = (y * cw + x) * 4;
        let maxA = 0;
        let col = [255, 255, 255];
        for (const orb of orbs) {
          const dx = (x - orb.cx) / orb.r;
          const dy = (y - orb.cy) / (orb.r * 0.86);
          const dist = Math.hypot(dx, dy);
          if (dist < 1.35) {
            const a = dist < 0.72 ? 245 : Math.round(clamp((1.35 - dist) / 0.63, 0, 1) * 210);
            if (a > maxA) { maxA = a; col = orb.color; }
          }
        }
        rgba[di] = col[0]; rgba[di + 1] = col[1]; rgba[di + 2] = col[2]; rgba[di + 3] = maxA;
      }
    }
    return trimAndSave(id, cw, ch, rgba);
  }

  // Blazing Gold/Yellow Part 48 (Fano Tetrahedron) - pure smooth golden energy halo
  if (id === 48) {
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const ax = x + x0, ay = y + y0;
        const di = (y * cw + x) * 4;
        if (isMasked(ax, ay, masks)) {
          rgba[di + 3] = 0;
          continue;
        }
        const si = (ay * W + ax) * 4;
        const r = srcBuf[si], g = srcBuf[si + 1], b = srcBuf[si + 2];
        const greenDiff = g - Math.min(r, b);
        const lum = (r + g + b) / 3;
        if (greenDiff <= 18) {
          rgba[di + 3] = 0;
        } else {
          const glow = clamp((greenDiff - 18) / 84, 0, 1);
          const hot = clamp((lum - 175) / 65, 0, 1);
          rgba[di] = 255;
          rgba[di + 1] = clamp(Math.round(212 + hot * 42), 0, 255);
          rgba[di + 2] = clamp(Math.round(Math.pow(hot, 1.3) * 185), 0, 255);
          rgba[di + 3] = clamp(Math.round(Math.pow(glow, 0.72) * 245), 0, 255);
        }
      }
    }
    removeTinyIslands(cw, ch, rgba, 40);
    return trimAndSave(id, cw, ch, rgba);
  }

  // Standard parts + Sclera interior protection for 18 and 22
  const isBgCandidate = (x, y) => {
    const ax = x + x0, ay = y + y0;
    if (isMasked(ax, ay, masks)) return true;
    const si = (ay * W + ax) * 4;
    const r = srcBuf[si], g = srcBuf[si + 1], b = srcBuf[si + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const chroma = maxC - minC;
    return minC >= 216 && chroma <= 26;
  };

  // For 18 & 22 (Left & Right Sclera Base), fill inside eye outline using vertical/horizontal ray containment!
  const bg = new Uint8Array(cw * ch);
  const qx = new Int32Array(cw * ch);
  const qy = new Int32Array(cw * ch);
  let head = 0, tail = 0;

  // Build barrier for 18 & 22 by sealing bottom outline gently (the bottom eyelid line has a 2px thin opening on the sheet)
  const solidWall = new Uint8Array(cw * ch);
  if (id === 18 || id === 22) {
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (!isBgCandidate(x, y)) solidWall[y * cw + x] = 1;
      }
    }
    // 2px morphological closing on solidWall so flood fill cannot leak into the sclera center!
    const dilated = new Uint8Array(cw * ch);
    for (let y = 1; y < ch - 1; y++) {
      for (let x = 1; x < cw - 1; x++) {
        let any = 0;
        for (let dy = -2; dy <= 2 && !any; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < cw && ny >= 0 && ny < ch && solidWall[ny * cw + nx]) {
              any = 1; break;
            }
          }
        }
        dilated[y * cw + x] = any;
      }
    }
    const tryPushSclera = (x, y) => {
      const idx = y * cw + x;
      if (!bg[idx] && !dilated[idx]) {
        bg[idx] = 1; qx[tail] = x; qy[tail] = y; tail++;
      }
    };
    for (let x = 0; x < cw; x++) { tryPushSclera(x, 0); tryPushSclera(x, ch - 1); }
    for (let y = 0; y < ch; y++) { tryPushSclera(0, y); tryPushSclera(cw - 1, y); }
    while (head < tail) {
      const cx = qx[head], cy = qy[head]; head++;
      if (cx > 0) tryPushSclera(cx - 1, cy);
      if (cx + 1 < cw) tryPushSclera(cx + 1, cy);
      if (cy > 0) tryPushSclera(cx, cy - 1);
      if (cy + 1 < ch) tryPushSclera(cx, cy + 1);
    }
    // Also clean dilated outer shell where original pixel was light background outside solidWall
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const idx = y * cw + x;
        if (!bg[idx]) continue;
      }
    }
  } else {
    const tryPush = (x, y) => {
      const idx = y * cw + x;
      if (!bg[idx] && isBgCandidate(x, y)) {
        bg[idx] = 1; qx[tail] = x; qy[tail] = y; tail++;
      }
    };
    for (let x = 0; x < cw; x++) { tryPush(x, 0); tryPush(x, ch - 1); }
    for (let y = 0; y < ch; y++) { tryPush(0, y); tryPush(cw - 1, y); }
    while (head < tail) {
      const cx = qx[head], cy = qy[head]; head++;
      if (cx > 0) tryPush(cx - 1, cy);
      if (cx + 1 < cw) tryPush(cx + 1, cy);
      if (cy > 0) tryPush(cx, cy - 1);
      if (cy + 1 < ch) tryPush(cx, cy + 1);
    }
  }

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const idx = y * cw + x;
      const di = idx * 4;
      if (bg[idx] || isMasked(x + x0, y + y0, masks)) {
        rgba[di + 3] = 0;
        continue;
      }
      const si = ((y + y0) * W + (x + x0)) * 4;
      let r = srcBuf[si], g = srcBuf[si + 1], b = srcBuf[si + 2];

      // Subtle tactical gold-charcoal tint on fingerless gloves (39, 40)
      if ((id === 39 || id === 40) && g > r + 4 && g > b + 4) {
        const greenShift = g - r;
        r = clamp(Math.round(r * 0.72 + greenShift * 0.6), 0, 255);
        g = clamp(Math.round(g * 0.58), 0, 255);
        b = clamp(Math.round(b * 0.38), 0, 255);
      }

      let touchesBg = false;
      for (let dy = -1; dy <= 1 && !touchesBg; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= cw || ny < 0 || ny >= ch || bg[ny * cw + nx]) {
            touchesBg = true; break;
          }
        }
      }

      let a = 255;
      if (touchesBg) {
        const lum = (r + g + b) / 3;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum > 165 && chroma < 30) {
          a = clamp(Math.round(((236 - lum) / 72) * 255), 0, 255);
          r = clamp(Math.round(r * 0.45), 0, 255);
          g = clamp(Math.round(g * 0.45), 0, 255);
          b = clamp(Math.round(b * 0.45), 0, 255);
        }
      }

      rgba[di] = r;
      rgba[di + 1] = g;
      rgba[di + 2] = b;
      rgba[di + 3] = a;
    }
  }

  removeTinyIslands(cw, ch, rgba, 55);
  return trimAndSave(id, cw, ch, rgba);
}

function trimAndSave(id, cw, ch, rgba) {
  let minX = cw, maxX = -1, minY = ch, maxY = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (rgba[(y * cw + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    throw new Error(`Empty sprite for part ${id}`);
  }
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const trimmed = Buffer.alloc(tw * th * 4);
  for (let y = 0; y < th; y++) {
    const srcOff = ((y + minY) * cw + minX) * 4;
    rgba.copy(trimmed, y * tw * 4, srcOff, srcOff + tw * 4);
  }
  const fname = `part-${String(id).padStart(2, '0')}.png`;
  const outPath = path.join(OUT_DIR, fname);
  execFileSync('convert', ['-size', `${tw}x${th}`, '-depth', '8', 'rgba:-', outPath], {
    input: trimmed,
  });
  return { id, file: `/assets/sprites/${fname}`, w: tw, h: th };
}

const manifest = [];
for (const [id, x0, y0, x1, y1, masks] of PARTS) {
  manifest.push(extractPart(id, x0, y0, x1, y1, masks));
}

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Re-extracted ${manifest.length} sprites cleanly.`);

const files = manifest.map((m) => path.join(OUT_DIR, `part-${String(m.id).padStart(2, '0')}.png`));
execFileSync('montage', [
  ...files,
  '-background', '#070602',
  '-tile', '8x6',
  '-geometry', '128x128+6+6',
  CONTACT_SHEET,
]);
console.log('Updated contact sheet written to', CONTACT_SHEET);
