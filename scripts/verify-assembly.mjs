import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const CW = 360;
const CH = 500;
const manifest = JSON.parse(fs.readFileSync('public/assets/sprites/manifest.json', 'utf8'));

const sprites = new Map();
for (const m of manifest) {
  const file = `public${m.file}`;
  const buf = execFileSync('convert', [file, '-depth', '8', 'rgba:-'], { maxBuffer: 10 * 1024 * 1024 });
  sprites.set(m.id, { ...m, buf });
}

// [partId, cx, cy, targetW, scaleYMult, rotDeg, flipX, flipY, opacity]
export const CANONICAL_RIG_LAYOUT = [
  // Ribbons & back silhouette
  [10, 214, 96,  52, 1.0,  166, false, true,  1], // Left ribbon tail
  [11, 218, 108, 42, 1.0,  -66, false, false, 1], // Right ribbon tail
  [2,  180, 74,  84, 1.0,  0,   false, false, 1], // Back spiky hair
  [34, 180, 276, 270, 1.38, 0,  false, false, 1], // Wide billowing back cape drapery

  // Legs & Footwear
  [41, 180, 294, 96, 1.05, 0,   false, false, 1], // Dark trousers & pelvis
  [42, 138, 344, 54, 1.05, 19,  false, false, 1], // Left thigh wrap + holster
  [43, 222, 344, 48, 1.05, -19, false, false, 1], // Right thigh wrap
  [44, 114, 398, 34, 1.08, 18,  false, false, 1], // Left shin wrap
  [45, 246, 398, 34, 1.08, -18, false, false, 1], // Right shin wrap
  [46, 92,  448, 52, 1.0,  5,   false, false, 1], // Left ninja sandal
  [47, 268, 450, 52, 1.0,  -5,  false, false, 1], // Right ninja sandal

  // Torso & Open Flared Cape Wings
  [35, 180, 212, 92, 1.15, 0,   false, false, 1], // Golden tunic torso (full chest visible!)
  [32, 114, 216, 136, 1.25, 18, false, false, 1], // Left cape shoulder/wing sweeping out
  [33, 246, 216, 138, 1.25, -18, false, false, 1], // Right cape shoulder/wing sweeping out
  [31, 180, 140, 84, 1.0,  0,   false, false, 1], // Back cloak collar
  [30, 180, 150, 80, 1.0,  0,   false, false, 1], // High cloak collar front

  // Neck & Face Base
  [13, 180, 129, 44, 1.0,  0,   false, false, 1], // Neck & throat
  [12, 180, 95,  56, 1.0,  0,   false, false, 1], // Face base

  // 7-Layer Golden Jelly Eyes + Brows
  [18, 169, 98,  15.5, 1.0, 0, false, false, 1],   // Left sclera
  [19, 170, 98,  10,   1.0, 0, false, false, 1],   // Left iris
  [20, 170, 97,  10,   1.0, 0, false, false, 0.95],// Left jelly highlights
  [17, 169, 97,  17,   1.0, 0, false, false, 1],   // Left eyelid
  [15, 168, 90,  16,   1.0, 4, false, false, 1],   // Left brow

  [22, 191, 98,  15.5, 1.0, 0, false, false, 1],   // Right sclera
  [23, 190, 98,  10,   1.0, 0, false, false, 1],   // Right iris
  [24, 190, 97,  10,   1.0, 0, false, false, 0.95],// Right jelly highlights
  [21, 191, 97,  17,   1.0, 0, false, false, 1],   // Right eyelid
  [16, 192, 90,  16,   1.0, -4, false, false, 1],  // Right brow

  // Mouth & Face Mask
  [25, 180, 113, 18, 1.0, 0, false, false, 0],     // AIUEO A
  [14, 180, 113, 47, 1.0, 0, false, false, 1],     // Tactical face mask

  // Headband & Hair
  [8,  180, 81,  61, 1.0, 0, false, false, 1],     // Headband base
  [9,  180, 82,  36, 1.0, 0, false, false, 1],     // Headband plate
  [6,  152, 93,  16, 1.0, 8, false, false, 1],     // Left side hair
  [7,  208, 93,  15, 1.0, -8, false, false, 1],    // Right side hair
  [4,  159, 79,  36, 1.0, 0, false, false, 1],     // Left front bangs
  [5,  201, 79,  38, 1.0, 0, false, false, 1],     // Right front bangs
  [3,  180, 74,  44, 1.0, 0, false, false, 1],     // Upper bangs center
  [1,  180, 52,  88, 1.0, 0, false, false, 1],     // Spiky crown hair

  // Casting Arms & Fano Tetrahedron
  [37, 128, 182, 42, 1.0,  26,  false, false, 1],  // Left upper arm
  [38, 232, 182, 42, 1.0,  -26, false, false, 1],  // Right upper arm
  [39, 122, 198, 52, 1.0,  -12, false, true,  1],  // Left forearm & hand
  [40, 238, 198, 52, 1.0,  12,  false, true,  1],  // Right forearm & hand
  [48, 180, 198, 128, 1.0, 0,   false, false, 1],  // Fano Tetrahedron halo
];

const out = Buffer.alloc(CW * CH * 4);
for (let i = 0; i < CW * CH; i++) {
  out[i * 4] = 7; out[i * 4 + 1] = 6; out[i * 4 + 2] = 2; out[i * 4 + 3] = 255;
}

for (const [id, cx, cy, targetW, scaleYMult, rotDeg, flipX, flipY, opacity] of CANONICAL_RIG_LAYOUT) {
  if (opacity <= 0) continue;
  const sp = sprites.get(id);
  const scaleX = targetW / sp.w;
  const scaleY = scaleX * scaleYMult;
  const targetH = sp.h * scaleY;
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const boundR = Math.ceil(Math.hypot(targetW, targetH) * 0.6);

  for (let py = Math.max(0, Math.floor(cy - boundR)); py <= Math.min(CH - 1, Math.ceil(cy + boundR)); py++) {
    for (let px = Math.max(0, Math.floor(cx - boundR)); px <= Math.min(CW - 1, Math.ceil(cx + boundR)); px++) {
      const dx = px - cx;
      const dy = py - cy;
      let lx = (dx * cos + dy * sin) / scaleX;
      let ly = (-dx * sin + dy * cos) / scaleY;
      if (flipX) lx = -lx;
      if (flipY) ly = -ly;
      const sx = lx + sp.w * 0.5;
      const sy = ly + sp.h * 0.5;
      if (sx < 0 || sx >= sp.w - 1 || sy < 0 || sy >= sp.h - 1) continue;
      const x0 = Math.floor(sx), y0 = Math.floor(sy);
      const fx = sx - x0, fy = sy - y0;
      const sample = (ox, oy) => {
        const si = ((y0 + oy) * sp.w + (x0 + ox)) * 4;
        return [sp.buf[si], sp.buf[si + 1], sp.buf[si + 2], sp.buf[si + 3]];
      };
      const p00 = sample(0, 0), p10 = sample(1, 0), p01 = sample(0, 1), p11 = sample(1, 1);
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const sr = p00[0] * w00 + p10[0] * w10 + p01[0] * w01 + p11[0] * w11;
      const sg = p00[1] * w00 + p10[1] * w10 + p01[1] * w01 + p11[1] * w11;
      const sb = p00[2] * w00 + p10[2] * w10 + p01[2] * w01 + p11[2] * w11;
      const sa = ((p00[3] * w00 + p10[3] * w10 + p01[3] * w01 + p11[3] * w11) / 255) * opacity;
      if (sa <= 0.01) continue;
      const di = (py * CW + px) * 4;
      out[di] = Math.round(sr * sa + out[di] * (1 - sa));
      out[di + 1] = Math.round(sg * sa + out[di + 1] * (1 - sa));
      out[di + 2] = Math.round(sb * sa + out[di + 2] * (1 - sa));
    }
  }
}

execFileSync('convert', ['-size', `${CW}x${CH}`, '-depth', '8', 'rgba:-', '.playwright-cli/assembled-only2.png'], { input: out });
execFileSync('convert', [
  '.playwright-cli/base-model-ref.png',
  '-resize', `x${CH}`,
  '.playwright-cli/assembled-only2.png',
  '+append',
  '.playwright-cli/assembled-vs-base2.png',
]);
console.log('Wrote .playwright-cli/assembled-vs-base2.png');
