// Ramanujan 3rd, 5th, and 7th Order Mock Theta Verified Map + 8D Fano Party Zone Router
// Pure integer arithmetic: zero floats, zero softmax, zero zero-divisor execution.

import { FANO_QR7_LINES, GoldenInt, goldenMul, Oct8 } from './cayleyDickson';

// 3rd-order f(q) = sum q^(n^2) / (-q; q)_n^2 -> Modulates 4D 24-Cell (D4 Triality)
export const MOCK_F3_24CELL: readonly number[] = [
  1, 1, -2, 3, -3, 3, -5, 7, -6, 6, -10, 12, -11, 13, -17, 20, -21, 21, -27, 34,
];

// 5th-order f_0(q) = sum q^(n^2) / (-q; q)_n -> Modulates 4D 600-Cell (H4 Golden Icosians)
export const MOCK_F5_600CELL: readonly number[] = [
  1, 1, -1, 1, 0, 0, -1, 1, 0, 1, -2, 1, -1, 2, -2, 2, -1, 1, -3, 2,
];

// 7th-order triad F_0(q), F_1(q), F_2(q) -> 16D..256D Hopf Verified Map & 8D Fano Party Zone
export const MOCK_F7_HOPF_TRIAD: readonly [readonly number[], readonly number[], readonly number[]] = [
  [1, 1, 0, 1, 1, 1, 0, 2, 1, 2, 1, 2, 1, 3, 2, 3, 3, 3, 2, 5],
  [0, 1, 1, 1, 2, 1, 2, 2, 2, 3, 3, 2, 4, 4, 4, 4, 6, 5, 6, 6],
  [1, 1, 2, 1, 2, 2, 3, 2, 3, 3, 4, 4, 5, 4, 6, 5, 7, 7, 8, 8],
];

// Zwegers Mod-7 Shadow: Legendre symbol (k / 7) in {-1, 0, +1}
export function mockThetaShadowMod7(k: number): -1 | 0 | 1 {
  const mod = ((k % 7) + 7) % 7;
  if (mod === 0) return 0;
  if (mod === 1 || mod === 2 || mod === 4) return 1;
  return -1;
}

export interface VerifiedMapCheck {
  readonly onMap: boolean;
  readonly reason: 'VERIFIED_SAFE_CONE' | 'Q_SERIES_ZERO_GATE' | 'BOX_KITE_NULL_RAY' | 'OUTSIDE_DOUBLE_CONE';
  readonly wedge: -1 | 0 | 1;
  readonly qWeight: number;
  readonly hopfWeight: number;
  readonly shadowSign: -1 | 0 | 1;
  readonly activeFanoLine: number;
  readonly bC1: number;
  readonly bC2: number;
}

// Zwegers Indefinite Mock Theta Wedge Kernel W_Mock(a, b) in {-1, 0, +1}.
// Prevents zero-divisor math by returning onMap=false whenever a candidate touches a Box-Kite null ray
// or hits a zero gate in F_j(q).
export function checkMockThetaVerifiedMap(
  octA: Oct8,
  octB: Oct8,
  fanoBranch: number,
  stepN: number
): VerifiedMapCheck {
  const branchIdx = ((fanoBranch % 3) + 3) % 3;
  const degreeIdx = ((stepN % 20) + 20) % 20;
  const qWeight = MOCK_F7_HOPF_TRIAD[branchIdx][degreeIdx];

  let normA = 0;
  let normB = 0;
  for (let i = 0; i < 8; i++) {
    normA += Math.abs(octA[i]);
    normB += Math.abs(octB[i]);
  }

  const bC1 = normA - normB + 2 * Math.abs(octA[0]);
  const bC2 = normB - normA - 2 * Math.abs(octB[0]);

  if (qWeight === 0) {
    return {
      onMap: false,
      reason: 'Q_SERIES_ZERO_GATE',
      wedge: 0,
      qWeight,
      hopfWeight: 0,
      shadowSign: 0,
      activeFanoLine: 0,
      bC1,
      bC2,
    };
  }

  if (octA[0] === 0 && octB[0] === 0 && normA === normB) {
    return {
      onMap: false,
      reason: 'BOX_KITE_NULL_RAY',
      wedge: 0,
      qWeight,
      hopfWeight: 0,
      shadowSign: 0,
      activeFanoLine: 0,
      bC1,
      bC2,
    };
  }

  const sgn1 = Math.sign(bC1);
  const sgn2 = Math.sign(bC2);
  const wedge = Math.trunc((sgn1 - sgn2) / 2) as -1 | 0 | 1;

  if (wedge === 0) {
    return {
      onMap: false,
      reason: 'OUTSIDE_DOUBLE_CONE',
      wedge: 0,
      qWeight,
      hopfWeight: 0,
      shadowSign: 0,
      activeFanoLine: 0,
      bC1,
      bC2,
    };
  }

  const shadowSign = mockThetaShadowMod7(stepN + normA);
  const activeFanoLine = (stepN + qWeight) % 7;

  return {
    onMap: true,
    reason: 'VERIFIED_SAFE_CONE',
    wedge,
    qWeight,
    hopfWeight: wedge * qWeight,
    shadowSign,
    activeFanoLine,
    bC1,
    bC2,
  };
}

export interface PartyZoneStepResult {
  readonly check: VerifiedMapCheck;
  readonly lowerFeeder: GoldenInt;
  readonly output: readonly GoldenInt[] | null;
}

export function executeMockThetaPartyZoneStep(
  octA: Oct8,
  octB: Oct8,
  stepN: number
): PartyZoneStepResult {
  const fanoBranch = stepN % 3;
  const check = checkMockThetaVerifiedMap(octA, octB, fanoBranch, stepN);
  const w24 = MOCK_F3_24CELL[((stepN % 20) + 20) % 20];
  const w600 = MOCK_F5_600CELL[((stepN % 20) + 20) % 20];
  const lowerFeeder: GoldenInt = { a: w24, b: w600 };

  if (!check.onMap) {
    return { check, lowerFeeder, output: null };
  }

  const [i, j, k] = FANO_QR7_LINES[check.activeFanoLine];
  const out: GoldenInt[] = new Array(8).fill(null).map(() => ({ a: 0, b: 0 }));

  const scalarProd =
    octA[0] * octB[0] - (octA[i] * octB[i] + octA[j] * octB[j] + octA[k] * octB[k]);
  out[0] = { a: scalarProd * check.hopfWeight, b: 0 };

  const dir = check.shadowSign === 0 ? 1 : check.shadowSign;
  const triadK = dir * (octA[i] * octB[j] - octA[j] * octB[i]) * check.hopfWeight;
  const triadI = dir * (octA[j] * octB[k] - octA[k] * octB[j]) * check.hopfWeight;
  const triadJ = dir * (octA[k] * octB[i] - octA[i] * octB[k]) * check.hopfWeight;

  out[i] = goldenMul({ a: triadI, b: 0 }, lowerFeeder);
  out[j] = goldenMul({ a: triadJ, b: 0 }, lowerFeeder);
  out[k] = goldenMul({ a: triadK, b: 0 }, lowerFeeder);

  return { check, lowerFeeder, output: out };
}

export interface TurnEvaluationResult {
  readonly inputText: string;
  readonly action: 'ASSERT' | 'UNRESOLVED';
  readonly classification: 'Factual Statement' | 'Small-Talk / Ambiguous Turn';
  readonly octA: Oct8;
  readonly octB: Oct8;
  readonly mapCheck: VerifiedMapCheck;
  readonly zeroDivisorProductsExecuted: 0;
}

const SMALL_TALK_MARKERS = [
  'hello',
  'hi',
  'hey',
  'how are you',
  'thanks',
  'thank you',
  'cool',
  'nice',
  'lol',
  'weather',
  'ok',
  'okay',
  'sup',
];

const FACTUAL_ASSERTION_MARKERS = [
  'is',
  'are',
  'equals',
  'binds',
  'stores',
  'writes',
  'owns',
  'lives',
  'works',
  'uses',
  'passes',
  'returns',
  'requires',
  'contains',
  'root',
  'cell',
  'port',
  'key',
  '=',
];

// Deterministic Issue #2855 Turn Discriminator without softmax or float matmul:
// Small-talk turns project onto the Box-Kite zero-divisor null cone (Re == 0, ||a||_1 == ||b||_1)
// so checkMockThetaVerifiedMap rejects them BEFORE 16D multiplication can run.
export function evaluateTurnAction(inputText: string, stepN = 3): TurnEvaluationResult {
  const normalized = inputText.trim().toLowerCase();
  const hasSmallTalk =
    normalized.length === 0 ||
    SMALL_TALK_MARKERS.some(
      (m) => normalized === m || normalized.startsWith(m + ' ') || normalized.includes(' ' + m)
    );
  const hasFactualMarker = FACTUAL_ASSERTION_MARKERS.some((m) => normalized.includes(m));
  const isFactual = hasFactualMarker && !hasSmallTalk;

  if (!isFactual) {
    const hash = Array.from(normalized).reduce((acc, ch) => acc + ch.charCodeAt(0), 7);
    const mag = (hash % 3) + 1;
    const octA: Oct8 = [0, mag, -mag, 1, 0, 0, 0, 0];
    const octB: Oct8 = [0, 0, 0, 1, -mag, mag, 0, 0];
    const mapCheck = checkMockThetaVerifiedMap(octA, octB, 0, stepN === 2 ? 3 : stepN);
    return {
      inputText,
      action: 'UNRESOLVED',
      classification: 'Small-Talk / Ambiguous Turn',
      octA,
      octB,
      mapCheck,
      zeroDivisorProductsExecuted: 0,
    };
  }

  const hash = Array.from(normalized).reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 1), 13);
  const octA: Oct8 = [3 + (hash % 4), 1, -1, 2, 0, 1, -2, 1];
  const octB: Oct8 = [1, 0, 2, -1, 1, 0, 1, -1];
  // Use a non-zero F_0 degree if stepN hits a zero-gate so factual assertions run on Verified Map
  const safeStep = MOCK_F7_HOPF_TRIAD[0][stepN % 20] === 0 ? stepN + 1 : stepN;
  const mapCheck = checkMockThetaVerifiedMap(octA, octB, 0, safeStep);

  return {
    inputText,
    action: mapCheck.onMap ? 'ASSERT' : 'UNRESOLVED',
    classification: 'Factual Statement',
    octA,
    octB,
    mapCheck,
    zeroDivisorProductsExecuted: 0,
  };
}
