// Masked 43-Part "Nano Banana 3" Articulated Sprite Atlas Layout (360 x 505 canonical stage)
// Proper z-depth ordering: back cloak -> shin wraps -> sandals -> thighs -> trousers -> torso ->
// articulated shoulder/elbow/wrist arm chains -> neck/head/mask/hair -> Fano tetrahedron.

import type { RigTransform } from './ninjaRig';

export interface SpritePartPlacement {
  readonly id: number;
  readonly file: string;
  readonly naturalW: number;
  readonly naturalH: number;
  readonly cx: number;
  readonly cy: number;
  readonly targetW: number;
  readonly scaleYMult: number;
  readonly baseRotDeg: number;
  readonly flipX?: boolean;
  readonly flipY?: boolean;
  readonly baseOpacity?: number;
  /** Offset from sprite center for rotational joint pivot */
  readonly pivotDx?: number;
  readonly pivotDy?: number;
}

export const RIG_VIEWBOX_W = 360;
export const RIG_VIEWBOX_H = 505;

export const ARM_JOINTS = {
  leftShoulder: { x: 140, y: 162 },
  leftElbow: { x: 118, y: 217 },
  rightShoulder: { x: 220, y: 162 },
  rightElbow: { x: 242, y: 217 },
} as const;

export const SPRITE_RIG_LAYERS: readonly SpritePartPlacement[] = [
  // 1. Back Ribbons, Back Hair, Back Cloak Collar, Cape Wings & Back Drapery (strictly behind torso & arms)
  { id: 10, file: '/assets/sprites/part-10.png', naturalW: 161, naturalH: 76,  cx: 214, cy: 108, targetW: 52,  scaleYMult: 1.0,  baseRotDeg: 166, flipY: true, pivotDx: -20, pivotDy: 0 },
  { id: 11, file: '/assets/sprites/part-11.png', naturalW: 111, naturalH: 129, cx: 218, cy: 120, targetW: 42,  scaleYMult: 1.0,  baseRotDeg: -66, pivotDx: -14, pivotDy: -14 },
  { id: 2,  file: '/assets/sprites/part-02.png', naturalW: 166, naturalH: 156, cx: 180, cy: 86,  targetW: 84,  scaleYMult: 1.0,  baseRotDeg: 0 },
  { id: 34, file: '/assets/sprites/part-34.png', naturalW: 263, naturalH: 180, cx: 180, cy: 280, targetW: 262, scaleYMult: 1.32, baseRotDeg: 0, pivotDy: -95 },
  { id: 32, file: '/assets/sprites/part-32.png', naturalW: 255, naturalH: 170, cx: 122, cy: 196, targetW: 132, scaleYMult: 1.15, baseRotDeg: -4, pivotDx: 28, pivotDy: -38 },
  { id: 33, file: '/assets/sprites/part-33.png', naturalW: 265, naturalH: 171, cx: 238, cy: 196, targetW: 134, scaleYMult: 1.15, baseRotDeg: 4,  pivotDx: -28, pivotDy: -38 },
  { id: 31, file: '/assets/sprites/part-31.png', naturalW: 206, naturalH: 110, cx: 180, cy: 140, targetW: 80,  scaleYMult: 1.0,  baseRotDeg: 0 },

  // 2. Lower Body Depth Stack: Shins (44,45) -> Sandals (46,47) -> Thighs & Holster (36,42,43) -> Trousers ON TOP (41)
  { id: 44, file: '/assets/sprites/part-44.png', naturalW: 60,  naturalH: 119, cx: 118, cy: 396, targetW: 34,  scaleYMult: 1.08, baseRotDeg: 17 },
  { id: 45, file: '/assets/sprites/part-45.png', naturalW: 60,  naturalH: 119, cx: 242, cy: 396, targetW: 34,  scaleYMult: 1.08, baseRotDeg: -17 },
  { id: 46, file: '/assets/sprites/part-46.png', naturalW: 94,  naturalH: 132, cx: 95,  cy: 446, targetW: 52,  scaleYMult: 1.0,  baseRotDeg: 5 },
  { id: 47, file: '/assets/sprites/part-47.png', naturalW: 94,  naturalH: 132, cx: 265, cy: 446, targetW: 52,  scaleYMult: 1.0,  baseRotDeg: -5 },
  { id: 36, file: '/assets/sprites/part-36.png', naturalW: 147, naturalH: 129, cx: 139, cy: 344, targetW: 44,  scaleYMult: 1.0,  baseRotDeg: 18 },
  { id: 42, file: '/assets/sprites/part-42.png', naturalW: 115, naturalH: 131, cx: 141, cy: 346, targetW: 48,  scaleYMult: 1.05, baseRotDeg: 18 },
  { id: 43, file: '/assets/sprites/part-43.png', naturalW: 101, naturalH: 131, cx: 219, cy: 346, targetW: 44,  scaleYMult: 1.05, baseRotDeg: -18 },
  { id: 41, file: '/assets/sprites/part-41.png', naturalW: 194, naturalH: 181, cx: 180, cy: 286, targetW: 100, scaleYMult: 0.98, baseRotDeg: 0 },

  // 3. Torso Tunic, Neck & Front High Cloak Collar
  { id: 35, file: '/assets/sprites/part-35.png', naturalW: 155, naturalH: 175, cx: 180, cy: 205, targetW: 88,  scaleYMult: 1.12, baseRotDeg: 0 },
  { id: 13, file: '/assets/sprites/part-13.png', naturalW: 129, naturalH: 117, cx: 180, cy: 140, targetW: 43,  scaleYMult: 1.0,  baseRotDeg: 0 },
  { id: 30, file: '/assets/sprites/part-30.png', naturalW: 190, naturalH: 130, cx: 180, cy: 147, targetW: 80,  scaleYMult: 1.0,  baseRotDeg: 0 },

  // 4. Articulated Arm Chains (Shoulder 37/38 -> Elbow/Wrist/Hand 39/40, completely clear of cloak)
  { id: 39, file: '/assets/sprites/part-39.png', naturalW: 102, naturalH: 157, cx: 105, cy: 185, targetW: 46,  scaleYMult: 1.0,  baseRotDeg: 58,  flipY: true, pivotDx: 12, pivotDy: 30 },
  { id: 37, file: '/assets/sprites/part-37.png', naturalW: 88,  naturalH: 143, cx: 130, cy: 191, targetW: 42,  scaleYMult: 1.04, baseRotDeg: 13,  pivotDx: 10, pivotDy: -29 },
  { id: 40, file: '/assets/sprites/part-40.png', naturalW: 101, naturalH: 157, cx: 255, cy: 185, targetW: 46,  scaleYMult: 1.0,  baseRotDeg: -58, flipY: true, pivotDx: -12, pivotDy: 30 },
  { id: 38, file: '/assets/sprites/part-38.png', naturalW: 88,  naturalH: 144, cx: 230, cy: 191, targetW: 42,  scaleYMult: 1.04, baseRotDeg: -13, pivotDx: -10, pivotDy: -29 },

  // 5. Head Base, 7-Layer Jelly Eyes & Brows (lowered to seat naturally into collar)
  { id: 12, file: '/assets/sprites/part-12.png', naturalW: 125, naturalH: 143, cx: 180, cy: 107, targetW: 56,  scaleYMult: 1.0,  baseRotDeg: 0 },
  { id: 18, file: '/assets/sprites/part-18.png', naturalW: 91,  naturalH: 56,  cx: 169, cy: 110, targetW: 15.5, scaleYMult: 1.0, baseRotDeg: 0 },
  { id: 19, file: '/assets/sprites/part-19.png', naturalW: 63,  naturalH: 64,  cx: 170, cy: 110, targetW: 10.0, scaleYMult: 1.0, baseRotDeg: 0 },
  { id: 20, file: '/assets/sprites/part-20.png', naturalW: 85,  naturalH: 69,  cx: 170, cy: 109, targetW: 10.0, scaleYMult: 1.0, baseRotDeg: 0, baseOpacity: 0.95 },
  { id: 17, file: '/assets/sprites/part-17.png', naturalW: 109, naturalH: 65,  cx: 169, cy: 109, targetW: 17.0, scaleYMult: 1.0, baseRotDeg: 0 },
  { id: 15, file: '/assets/sprites/part-15.png', naturalW: 52,  naturalH: 19,  cx: 168, cy: 102, targetW: 16.0, scaleYMult: 1.0, baseRotDeg: 4 },
  { id: 22, file: '/assets/sprites/part-22.png', naturalW: 90,  naturalH: 56,  cx: 191, cy: 110, targetW: 15.5, scaleYMult: 1.0, baseRotDeg: 0 },
  { id: 23, file: '/assets/sprites/part-23.png', naturalW: 63,  naturalH: 64,  cx: 190, cy: 110, targetW: 10.0, scaleYMult: 1.0, baseRotDeg: 0 },
  { id: 24, file: '/assets/sprites/part-24.png', naturalW: 85,  naturalH: 69,  cx: 190, cy: 109, targetW: 10.0, scaleYMult: 1.0, baseRotDeg: 0, baseOpacity: 0.95 },
  { id: 21, file: '/assets/sprites/part-21.png', naturalW: 109, naturalH: 65,  cx: 191, cy: 109, targetW: 17.0, scaleYMult: 1.0, baseRotDeg: 0 },
  { id: 16, file: '/assets/sprites/part-16.png', naturalW: 51,  naturalH: 19,  cx: 192, cy: 102, targetW: 16.0, scaleYMult: 1.0, baseRotDeg: -4 },

  // 6. Permanent Tactical Face Mask (14) — mouth sprites 25..29 completely removed
  { id: 14, file: '/assets/sprites/part-14.png', naturalW: 107, naturalH: 72,  cx: 180, cy: 124, targetW: 48,  scaleYMult: 1.0,  baseRotDeg: 0 },

  // 7. Headband & Spiky Hair Crown/Bangs
  { id: 8,  file: '/assets/sprites/part-08.png', naturalW: 155, naturalH: 57,  cx: 180, cy: 93,  targetW: 61,  scaleYMult: 1.0,  baseRotDeg: 0 },
  { id: 9,  file: '/assets/sprites/part-09.png', naturalW: 115, naturalH: 52,  cx: 180, cy: 94,  targetW: 36,  scaleYMult: 1.0,  baseRotDeg: 0 },
  { id: 6,  file: '/assets/sprites/part-06.png', naturalW: 46,  naturalH: 143, cx: 152, cy: 105, targetW: 16,  scaleYMult: 1.0,  baseRotDeg: 8,  pivotDy: -18 },
  { id: 7,  file: '/assets/sprites/part-07.png', naturalW: 41,  naturalH: 139, cx: 208, cy: 105, targetW: 15,  scaleYMult: 1.0,  baseRotDeg: -8, pivotDy: -18 },
  { id: 4,  file: '/assets/sprites/part-04.png', naturalW: 104, naturalH: 153, cx: 159, cy: 91,  targetW: 36,  scaleYMult: 1.0,  baseRotDeg: 0,  pivotDy: -16 },
  { id: 5,  file: '/assets/sprites/part-05.png', naturalW: 113, naturalH: 154, cx: 201, cy: 91,  targetW: 38,  scaleYMult: 1.0,  baseRotDeg: 0,  pivotDy: -16 },
  { id: 3,  file: '/assets/sprites/part-03.png', naturalW: 118, naturalH: 104, cx: 180, cy: 86,  targetW: 44,  scaleYMult: 1.0,  baseRotDeg: 0,  pivotDy: -14 },
  { id: 1,  file: '/assets/sprites/part-01.png', naturalW: 200, naturalH: 180, cx: 180, cy: 64,  targetW: 88,  scaleYMult: 1.0,  baseRotDeg: 0,  pivotDy: 16 },

  // 8. Glowing Fano Tetrahedron (48)
  { id: 48, file: '/assets/sprites/part-48.png', naturalW: 207, naturalH: 182, cx: 180, cy: 196, targetW: 132, scaleYMult: 1.0,  baseRotDeg: 0 },
];

export function computeJointPivotTransform(
  px: number,
  py: number,
  dx: number,
  dy: number,
  rotDeg: number,
  scaleX = 1,
  scaleY = 1
): string {
  return (
    `translate(${dx.toFixed(2)}, ${dy.toFixed(2)}) ` +
    `translate(${px.toFixed(2)}, ${py.toFixed(2)}) ` +
    `rotate(${rotDeg.toFixed(2)}) ` +
    `scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}) ` +
    `translate(${(-px).toFixed(2)}, ${(-py).toFixed(2)})`
  );
}

export function computeSpritePartTransform(
  spec: SpritePartPlacement,
  rig: RigTransform | undefined
): { transform: string; opacity: number } {
  const dx = rig?.dx ?? 0;
  const dy = rig?.dy ?? 0;
  // Scale down raw eye-gaze offset slightly so irises stay inside the anime sclera cleanly
  const isIris = spec.id === 19 || spec.id === 23;
  const scaledDx = isIris ? dx * 0.65 : dx;
  const scaledDy = isIris ? dy * 0.55 : dy;

  const totalRot = spec.baseRotDeg + (rig?.rotDeg ?? 0);
  const sx = rig?.scaleX ?? 1;
  const sy = rig?.scaleY ?? 1;
  const px = spec.cx + (spec.pivotDx ?? 0);
  const py = spec.cy + (spec.pivotDy ?? 0);

  // Flip around the sprite's own center BEFORE rotating around the joint pivot so endpoints stay locked on the joint
  const flipTf =
    spec.flipX || spec.flipY
      ? ` translate(${spec.cx.toFixed(2)}, ${spec.cy.toFixed(2)}) scale(${spec.flipX ? -1 : 1}, ${spec.flipY ? -1 : 1}) translate(${(-spec.cx).toFixed(2)}, ${(-spec.cy).toFixed(2)})`
      : '';

  // Face Mask (14) stays permanently opaque
  const opacity = spec.id === 14 ? 1.0 : (spec.baseOpacity ?? 1) * (rig?.opacity ?? 1);
  const transform = computeJointPivotTransform(px, py, scaledDx, scaledDy, totalRot, sx, sy) + flipTf;

  return { transform, opacity };
}
