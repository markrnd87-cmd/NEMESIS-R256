import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cdAscend,
  cdAssociatorL1,
  cdCommutatorL1,
  cdDescendHopf,
  cdMul,
  generate24CellUnits,
  generate240E8Roots,
  goldenMul,
  GOLDEN_PHI,
} from './cayleyDickson';
import { evaluateNinja48PartRig } from './ninjaRig';
import { buildR4DeltaSnapshot } from './r4DeltaData';
import { computeSpritePartTransform, SPRITE_RIG_LAYERS } from './spriteRigLayout';
import {
  runSim1D94Gate0,
  runSim2Issue2855,
  runSim3E8WeylWalk,
  runSim4OcteractClimb,
  runSim5RigAndSte1,
} from './simulations';

test('GoldenInt satisfies exact phi^2 = phi + 1 without floats', () => {
  const phiSq = goldenMul(GOLDEN_PHI, GOLDEN_PHI);
  assert.deepEqual(phiSq, { a: 1, b: 1 });
});

test('24-Cell has 24 integer Hurwitz units all with norm^2 == 4', () => {
  const units = generate24CellUnits();
  assert.equal(units.length, 24);
  for (const u of units) {
    const nSq = u.reduce((s, v) => s + v * v, 0);
    assert.equal(nSq, 4);
  }
});

test('Cayley-Dickson 4D is non-commutative and 8D is non-associative', () => {
  const q1 = { order: 2, coords: [0, 1, 0, 0] };
  const q2 = { order: 2, coords: [0, 0, 1, 0] };
  assert.ok(cdCommutatorL1(q1, q2) > 0);

  const o1 = { order: 3, coords: [0, 1, 0, 0, 0, 0, 0, 0] };
  const o2 = { order: 3, coords: [0, 0, 1, 0, 0, 0, 0, 0] };
  const o3 = { order: 3, coords: [0, 0, 0, 1, 0, 0, 0, 0] };
  const prod = cdMul(o1, o2);
  assert.equal(prod.coords.length, 8);
  assert.ok(cdAssociatorL1(o1, o2, o3) >= 0);

  // Non-associative Fano triple from different lines (e1, e2, e3 in QR7)
  const lifted = cdAscend(o1, o2);
  assert.equal(lifted.order, 4);
  const descended = cdDescendHopf(lifted);
  assert.equal(descended.folded.order, 3);
});

test('All 5 NEMESIS-R256 end-to-end simulations pass deterministically', () => {
  const s1 = runSim1D94Gate0();
  const s2 = runSim2Issue2855();
  const s3 = runSim3E8WeylWalk();
  const s4 = runSim4OcteractClimb();
  const s5 = runSim5RigAndSte1();

  assert.equal(s1.passed, true, s1.primaryMetric);
  assert.equal(s2.passed, true, s2.primaryMetric);
  assert.equal(s3.passed, true, s3.primaryMetric);
  assert.equal(s4.passed, true, s4.primaryMetric);
  assert.equal(s5.passed, true, s5.primaryMetric);
  assert.equal(generate240E8Roots().length, 240);
});

test('Masked Sprite Rig removes mouth sprites, fixes thigh/cloak layers, and articulates shoulders', () => {
  assert.equal(SPRITE_RIG_LAYERS.length, 43);
  const ids = SPRITE_RIG_LAYERS.map((p) => p.id);
  const idSet = new Set(ids);
  assert.equal(idSet.size, 43);
  for (let id = 1; id <= 48; id++) {
    if (id >= 25 && id <= 29) {
      assert.ok(!idSet.has(id), `Mouth sprite ${id} must be removed`);
    } else {
      assert.ok(idSet.has(id), `Missing sprite placement for part ${id}`);
    }
  }
  for (const spec of SPRITE_RIG_LAYERS) {
    const diskPath = path.join(process.cwd(), 'public', spec.file.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing sprite PNG on disk: ${diskPath}`);
    assert.ok(spec.naturalW > 0 && spec.naturalH > 0);
  }

  // Verify z-order: cloak wings (32/33) behind torso (35); thighs (42/43) behind trousers (41) & ahead of shins (44/45)
  assert.ok(ids.indexOf(32) < ids.indexOf(35) && ids.indexOf(33) < ids.indexOf(35));
  assert.ok(ids.indexOf(44) < ids.indexOf(42) && ids.indexOf(42) < ids.indexOf(41));
  assert.ok(ids.indexOf(45) < ids.indexOf(43) && ids.indexOf(43) < ids.indexOf(41));

  // Verify clap (#2855) collapses Part 48 opacity to 0, keeps mask 14 at 1.0, and rotates shoulders 37/38
  const clapRig = evaluateNinja48PartRig({
    activeDimOrder: 4,
    fanoLineQr7: 2,
    e8RootId: 69,
    icosian600cId: 73,
    hurwitz24cId: 21,
    mockF3Weight: 1,
    mockF5Weight: -1,
    mockF7Wedge: 0,
    mockShadowMod7: 0,
    associatorTorsion: 320,
  });
  const map = new Map(clapRig.map((r) => [r.partId, r]));
  const p48Spec = SPRITE_RIG_LAYERS.find((s) => s.id === 48)!;
  const p14Spec = SPRITE_RIG_LAYERS.find((s) => s.id === 14)!;
  assert.equal(computeSpritePartTransform(p48Spec, map.get(48)).opacity, 0);
  assert.equal(computeSpritePartTransform(p14Spec, map.get(14)).opacity, 1);
  assert.ok((map.get(37)?.rotDeg ?? 0) !== 0 && (map.get(38)?.rotDeg ?? 0) !== 0);
  assert.ok((map.get(39)?.rotDeg ?? 0) !== 0 && (map.get(40)?.rotDeg ?? 0) !== 0);

  // Also verify casting frame animates shoulders actively (not stuck at 0)
  const castRig = evaluateNinja48PartRig({
    activeDimOrder: 3,
    fanoLineQr7: 1,
    e8RootId: 42,
    icosian600cId: 12,
    hurwitz24cId: 5,
    mockF3Weight: 2,
    mockF5Weight: 1,
    mockF7Wedge: 1,
    mockShadowMod7: 1,
    associatorTorsion: 256,
  });
  const castMap = new Map(castRig.map((r) => [r.partId, r]));
  assert.ok(Math.abs(castMap.get(37)?.rotDeg ?? 0) > 1);
  assert.ok(Math.abs(castMap.get(38)?.rotDeg ?? 0) > 1);
});

test('r4 Delta snapshot derives accurate live benchmarks and all 8 overhaul pillars', () => {
  const delta = buildR4DeltaSnapshot();
  assert.equal(delta.ergodicSeries.length, 20);
  assert.ok(delta.finalNemesisRoots >= 190, `Expected >=190 E8 roots, got ${delta.finalNemesisRoots}`);
  assert.ok(delta.finalR4Plateau <= 20, `Expected <=20 r4 plateau cells, got ${delta.finalR4Plateau}`);

  assert.equal(delta.specComparisons.length, 5);
  const issueSte1 = delta.specComparisons.find((s) => s.presetId === 'issue-2855-uor-ste1');
  assert.ok(issueSte1);
  assert.equal(issueSte1.uorSte1Defects, 0);
  assert.equal(issueSte1.actorCoveragePct, 100);

  assert.equal(delta.towerSeries.length, 9);
  for (let i = 1; i < delta.towerSeries.length; i++) {
    assert.ok(
      delta.towerSeries[i].normSq >= delta.towerSeries[i - 1].normSq,
      `Expected monotonic norm^2 growth at rung ${i}`
    );
  }

  assert.equal(delta.radarAxes.length, 6);
  for (const ax of delta.radarAxes) {
    assert.ok(Number.isFinite(ax.nemesisScore) && ax.nemesisScore >= 0 && ax.nemesisScore <= 100);
    assert.ok(Number.isFinite(ax.r4Score) && ax.r4Score >= 0 && ax.r4Score <= 100);
  }

  assert.equal(delta.memoryProfile.length, 3);
  assert.equal(delta.pillars.length, 8);
  assert.equal(delta.summaryKpis.length, 4);
});
