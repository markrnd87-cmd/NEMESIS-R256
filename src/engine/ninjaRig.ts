// 43-Part Masked "Nano Banana 3" Live2D Ninja Rig Controller & Telemetry Mapping
// Connects every named rig component (01..24, 30..48; permanent mask 14, mouth sprites removed)
// to live NEMESIS-R256 algebraic state with full shoulder -> elbow -> wrist kinematics.

export interface NinjaRigTelemetry {
  readonly activeDimOrder: number; // 0..8 (1D..256D Octeract)
  readonly fanoLineQr7: number;    // 0..6 ({1,2,4} mod 7)
  readonly e8RootId: number;       // 0..239
  readonly icosian600cId: number;  // 0..119
  readonly hurwitz24cId: number;   // 0..23
  readonly mockF3Weight: number;   // 3rd-order f(q) -> 24-Cell hand seal & shoulder drive
  readonly mockF5Weight: number;   // 5th-order f0(q) -> 600-Cell cape wave
  readonly mockF7Wedge: number;    // 7th-order W_Mock; 0 = #2855 clap cutoff
  readonly mockShadowMod7: -1 | 0 | 1;
  readonly associatorTorsion: number;
  readonly activeAiueoMouth?: number; // Deprecated; kept optional only for legacy callers
}

export interface RigTransform {
  readonly partId: number;
  readonly dx: number;
  readonly dy: number;
  readonly rotDeg: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly opacity: number;
}

export interface RigPartInfo {
  readonly id: number;
  readonly name: string;
  readonly group: 'Hair & Headband' | 'Face & Jelly Eyes' | 'Cloak & Tunic' | 'Limbs & Hands' | 'Legs & Footwear' | 'Fano Jutsu Effect';
  readonly algebraicDriver: string;
}

export const RIG_PART_CATALOG: readonly RigPartInfo[] = [
  { id: 1, name: 'Crown Spiky Hair', group: 'Hair & Headband', algebraicDriver: 'Dim Order (1D-256D) + F0(q)' },
  { id: 2, name: 'Back Hair Silhouette', group: 'Hair & Headband', algebraicDriver: 'Dim Order (1D-256D)' },
  { id: 3, name: 'Bangs Center Lock', group: 'Hair & Headband', algebraicDriver: 'Mod-7 Shadow (k/7)' },
  { id: 4, name: 'Bangs Left Lock', group: 'Hair & Headband', algebraicDriver: 'Mod-7 Shadow (k/7)' },
  { id: 5, name: 'Bangs Right Lock', group: 'Hair & Headband', algebraicDriver: 'Mod-7 Shadow (k/7)' },
  { id: 6, name: 'Side Spike Left', group: 'Hair & Headband', algebraicDriver: 'Dim Ascension Updraft' },
  { id: 7, name: 'Side Spike Right', group: 'Hair & Headband', algebraicDriver: 'Dim Ascension Updraft' },
  { id: 8, name: 'Headband Cloth Base', group: 'Hair & Headband', algebraicDriver: 'PSL(2,7) Frame Lock' },
  { id: 9, name: 'Headband Forehead Plate', group: 'Hair & Headband', algebraicDriver: 'W_Mock Active Pulse' },
  { id: 10, name: 'Headband Ribbon Tail L', group: 'Hair & Headband', algebraicDriver: '7th-Order Mock Theta Wind' },
  { id: 11, name: 'Headband Ribbon Tail R', group: 'Hair & Headband', algebraicDriver: '7th-Order Mock Theta Wind' },
  { id: 12, name: 'Head & Jaw Base', group: 'Face & Jelly Eyes', algebraicDriver: 'Hurwitz 24-Cell Stance' },
  { id: 13, name: 'Neck & Throat Shadow', group: 'Face & Jelly Eyes', algebraicDriver: 'Hurwitz 24-Cell Stance' },
  { id: 14, name: 'Tactical Face Mask (Locked)', group: 'Face & Jelly Eyes', algebraicDriver: 'Permanent Seal (Opacity 1.0)' },
  { id: 15, name: 'Eyebrow Left', group: 'Face & Jelly Eyes', algebraicDriver: '#2855 Null-Cone Squint' },
  { id: 16, name: 'Eyebrow Right', group: 'Face & Jelly Eyes', algebraicDriver: '#2855 Null-Cone Squint' },
  { id: 17, name: 'Left Eyelid & Lash', group: 'Face & Jelly Eyes', algebraicDriver: 'E8 Gaze Elevation' },
  { id: 18, name: 'Left Sclera', group: 'Face & Jelly Eyes', algebraicDriver: 'E8 Gaze Frame' },
  { id: 19, name: 'Left Golden Jelly Iris', group: 'Face & Jelly Eyes', algebraicDriver: 'E8 Root #0..239 Tracking' },
  { id: 20, name: 'Left Jelly Specular', group: 'Face & Jelly Eyes', algebraicDriver: 'Fano Associator Torsion' },
  { id: 21, name: 'Right Eyelid & Lash', group: 'Face & Jelly Eyes', algebraicDriver: 'E8 Gaze Elevation' },
  { id: 22, name: 'Right Sclera', group: 'Face & Jelly Eyes', algebraicDriver: 'E8 Gaze Frame' },
  { id: 23, name: 'Right Golden Jelly Iris', group: 'Face & Jelly Eyes', algebraicDriver: 'E8 Root #0..239 Tracking' },
  { id: 24, name: 'Right Jelly Specular', group: 'Face & Jelly Eyes', algebraicDriver: 'Fano Associator Torsion' },
  { id: 30, name: 'High Cloak Collar (Front)', group: 'Cloak & Tunic', algebraicDriver: '600-Cell Shell Alignment' },
  { id: 31, name: 'High Cloak Collar (Back)', group: 'Cloak & Tunic', algebraicDriver: '600-Cell Shell Alignment' },
  { id: 32, name: 'Cape Left Wing', group: 'Cloak & Tunic', algebraicDriver: '5th-Order Mock Theta f0(q)' },
  { id: 33, name: 'Cape Right Wing', group: 'Cloak & Tunic', algebraicDriver: '5th-Order Mock Theta f0(q)' },
  { id: 34, name: 'Cape Back Drapery', group: 'Cloak & Tunic', algebraicDriver: '5th-Order Mock Theta f0(q)' },
  { id: 35, name: 'Golden Tunic Torso', group: 'Cloak & Tunic', algebraicDriver: '24-Cell Hurwitz Anchor' },
  { id: 36, name: 'Sash & Kunai Holster', group: 'Legs & Footwear', algebraicDriver: 'GoldenInt phi-Weight' },
  { id: 37, name: 'Left Shoulder & Upper Arm', group: 'Limbs & Hands', algebraicDriver: 'Lower O_8 Shoulder Swing' },
  { id: 38, name: 'Right Shoulder & Upper Arm', group: 'Limbs & Hands', algebraicDriver: 'Upper phi*O_8 Shoulder Swing' },
  { id: 39, name: 'Left Elbow, Wrist & Hand', group: 'Limbs & Hands', algebraicDriver: '3rd-Order f(q) / #2855 Clap' },
  { id: 40, name: 'Right Elbow, Wrist & Hand', group: 'Limbs & Hands', algebraicDriver: '3rd-Order f(q) / #2855 Clap' },
  { id: 41, name: 'Trousers Base (Top Layer)', group: 'Legs & Footwear', algebraicDriver: '600-Cell Grounding' },
  { id: 42, name: 'Left Thigh & Knee Wrap', group: 'Legs & Footwear', algebraicDriver: '600-Cell Grounding' },
  { id: 43, name: 'Right Thigh & Knee Wrap', group: 'Legs & Footwear', algebraicDriver: '600-Cell Grounding' },
  { id: 44, name: 'Left Shin Wrap', group: 'Legs & Footwear', algebraicDriver: '24-Cell Grid Lock' },
  { id: 45, name: 'Right Shin Wrap', group: 'Legs & Footwear', algebraicDriver: '24-Cell Grid Lock' },
  { id: 46, name: 'Left Ninja Sandal', group: 'Legs & Footwear', algebraicDriver: '1D Scalar Anchor' },
  { id: 47, name: 'Right Ninja Sandal', group: 'Legs & Footwear', algebraicDriver: '1D Scalar Anchor' },
  { id: 48, name: 'Fano Tetrahedron Jutsu', group: 'Fano Jutsu Effect', algebraicDriver: '8D Fano QR(7) + W_Mock Gate' },
];

export function vowelToRigPart(_charCode: number): 14 {
  return 14;
}

export function evaluateNinja48PartRig(t: NinjaRigTelemetry): RigTransform[] {
  const transforms: RigTransform[] = [];
  const e8Angle = (t.e8RootId / 240) * Math.PI * 2;
  const eyeGazeX = Math.cos(e8Angle) * 3.5;
  const eyeGazeY = Math.sin(e8Angle) * 2.0;
  const ascensionLift = t.activeDimOrder * 1.8 + Math.abs(t.mockF7Wedge) * 1.5;

  for (let id = 1; id <= 48; id++) {
    let dx = 0;
    let dy = 0;
    let rotDeg = 0;
    let scaleX = 1;
    let scaleY = 1;
    let opacity = 1;

    if (id >= 1 && id <= 7) {
      dy = -ascensionLift * 0.4;
      rotDeg = t.mockShadowMod7 * (id % 2 === 0 ? 4.5 : -4.5);
    } else if (id === 10 || id === 11) {
      rotDeg = t.mockF7Wedge * 6.0 + (id === 10 ? -ascensionLift : ascensionLift);
    } else if (id === 14) {
      // Tactical Face Mask stays permanently locked on at full opacity
      opacity = 1.0;
    } else if (id === 15 || id === 16) {
      dy = t.mockF7Wedge === 0 ? 2.5 : 0;
      rotDeg = t.mockF7Wedge === 0 ? (id === 15 ? 8 : -8) : 0;
    } else if (id === 19 || id === 23) {
      dx = eyeGazeX;
      dy = eyeGazeY;
    } else if (id === 20 || id === 24) {
      const shimmer = 1.0 + Math.min(t.associatorTorsion / 1024, 0.35);
      scaleX = shimmer;
      scaleY = shimmer;
    } else if (id >= 25 && id <= 29) {
      // Mouth sprites permanently removed
      opacity = 0.0;
    } else if (id >= 32 && id <= 34) {
      rotDeg = t.mockF5Weight * (id === 32 ? 4.5 : id === 33 ? -4.5 : 1.5);
      scaleX = 1.0 + Math.abs(t.mockF5Weight) * 0.035;
    } else if (id === 37 || id === 38) {
      // Active Shoulder & Upper Arm articulation driving connected elbow/wrist chains
      if (t.mockF7Wedge === 0) {
        dx = id === 37 ? 5.0 : -5.0;
        dy = -2.0;
        rotDeg = id === 37 ? -11.0 : 11.0;
      } else {
        dy = -ascensionLift * 0.25 + (id === 37 ? -1 : 1) * t.mockShadowMod7 * 1.3;
        rotDeg = (id === 37 ? 1 : -1) * (t.mockF3Weight * 2.1 + t.mockShadowMod7 * 2.2);
      }
    } else if (id === 39 || id === 40) {
      // Forearm, Wrist & Hand relative articulation around the elbow joint
      if (t.mockF7Wedge === 0) {
        rotDeg = id === 39 ? 14.0 : -14.0;
      } else {
        rotDeg = (id === 39 ? 1 : -1) * (t.mockF3Weight * 3.0 + t.mockShadowMod7 * 2.5);
      }
    } else if (id === 48) {
      if (t.mockF7Wedge === 0) {
        scaleX = 0;
        scaleY = 0;
        opacity = 0;
      } else {
        rotDeg = (t.fanoLineQr7 * 360) / 7 + t.mockShadowMod7 * 15;
        const pulse = 1.0 + (t.activeDimOrder - 3) * 0.12;
        scaleX = pulse;
        scaleY = pulse;
      }
    }

    transforms.push({ partId: id, dx, dy, rotDeg, scaleX, scaleY, opacity });
  }

  return transforms;
}
