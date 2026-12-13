import React, { useMemo, useState } from 'react';
import {
  buildR4DeltaSnapshot,
  DeltaCategory,
} from '../engine/r4DeltaData';
import type { AppView } from './TopBar';

interface R4DeltaViewProps {
  readonly onNavigate?: (view: AppView) => void;
}

const CATEGORY_FILTERS: readonly { id: DeltaCategory; label: string }[] = [
  { id: 'all', label: 'All Pillars' },
  { id: 'algebra', label: 'Algebra & Lattice' },
  { id: 'kernel', label: 'Memory & Kernel' },
  { id: 'governance', label: 'Spec & Governance' },
  { id: 'diagnostics', label: 'Rig & Diagnostics' },
];

const CATEGORY_TARGET_VIEW: Record<Exclude<DeltaCategory, 'all'>, { view: AppView; cta: string }> = {
  algebra: { view: 'algebra', cta: 'Open Algebra Explorer' },
  kernel: { view: 'simulations', cta: 'Verify in Simulations' },
  governance: { view: 'linter', cta: 'Test in STE1 Linter' },
  diagnostics: { view: 'studio', cta: 'Inspect Live Rig' },
};

export const R4DeltaView: React.FC<R4DeltaViewProps> = ({ onNavigate }) => {
  const [snapshot, setSnapshot] = useState(() => buildR4DeltaSnapshot());
  const [hoveredErgodicIdx, setHoveredErgodicIdx] = useState<number>(
    () => Math.max(0, buildR4DeltaSnapshot().ergodicSeries.length - 1)
  );
  const [activeRadarIdx, setActiveRadarIdx] = useState<number>(0);
  const [categoryFilter, setCategoryFilter] = useState<DeltaCategory>('all');

  const filteredPillars = useMemo(() => {
    if (categoryFilter === 'all') return snapshot.pillars;
    return snapshot.pillars.filter((p) => p.category === categoryFilter);
  }, [snapshot.pillars, categoryFilter]);

  const activePoint =
    snapshot.ergodicSeries[hoveredErgodicIdx] ??
    snapshot.ergodicSeries[snapshot.ergodicSeries.length - 1];
  const activeRadarAxis = snapshot.radarAxes[activeRadarIdx] ?? snapshot.radarAxes[0];

  // SVG Chart 1: Dual-Curve Ergodic State Transport geometry
  const ergW = 640;
  const ergH = 230;
  const ergPad = { top: 20, right: 28, bottom: 32, left: 46 };
  const ergInnerW = ergW - ergPad.left - ergPad.right;
  const ergInnerH = ergH - ergPad.top - ergPad.bottom;

  const mapErgX = (idx: number, total: number) =>
    ergPad.left + (total > 1 ? (idx / (total - 1)) * ergInnerW : 0);
  const mapErgY = (val: number) =>
    ergPad.top + ergInnerH - (Math.min(240, Math.max(0, val)) / 240) * ergInnerH;

  const nemesisPath = snapshot.ergodicSeries
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapErgX(i, snapshot.ergodicSeries.length).toFixed(1)},${mapErgY(pt.nemesisRoots).toFixed(1)}`)
    .join(' ');
  const nemesisAreaPath = snapshot.ergodicSeries.length > 0
    ? `${nemesisPath} L${mapErgX(snapshot.ergodicSeries.length - 1, snapshot.ergodicSeries.length).toFixed(1)},${(ergPad.top + ergInnerH).toFixed(1)} L${ergPad.left},${(ergPad.top + ergInnerH).toFixed(1)} Z`
    : '';
  const r4Path = snapshot.ergodicSeries
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mapErgX(i, snapshot.ergodicSeries.length).toFixed(1)},${mapErgY(pt.r4Cells).toFixed(1)}`)
    .join(' ');

  // SVG Chart 2: 6-Axis Radar geometry
  const radW = 380;
  const radH = 260;
  const radCx = 190;
  const radCy = 130;
  const radMaxR = 76;
  const axisCount = snapshot.radarAxes.length;

  const radarPoint = (axisIdx: number, pct: number) => {
    const angle = -Math.PI / 2 + (axisIdx / axisCount) * Math.PI * 2;
    const r = (pct / 100) * radMaxR;
    return {
      x: radCx + Math.cos(angle) * r,
      y: radCy + Math.sin(angle) * r,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
    };
  };

  const nemesisRadarPoly = snapshot.radarAxes
    .map((ax, i) => {
      const p = radarPoint(i, ax.nemesisScore);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');
  const r4RadarPoly = snapshot.radarAxes
    .map((ax, i) => {
      const p = radarPoint(i, ax.r4Score);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  // SVG Chart 4: Cayley-Dickson 1D..256D log2 norm curve
  const maxLogNorm = Math.max(
    1,
    ...snapshot.towerSeries.map((t) => Math.log2(Math.max(1, t.normSq)))
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Header Band */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#3D3100] pb-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-2xl font-bold text-[#FFD700] text-balance">
            Standard uor-r4 vs. NEMESIS-R256 Delta Analysis
          </h1>
          <p className="mt-1 text-sm text-[#CCA300]">
            Empirical comparison across algebraic transport, zero-divisor gating, CUDA LUT memory footprint, and deterministic UOR-STE1 specification linting.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSnapshot(buildR4DeltaSnapshot())}
          className="border border-[#FFD700] bg-[#FFD700] px-4 py-2 text-xs font-bold text-black whitespace-nowrap shrink-0 hover:bg-[#FFEE00]"
        >
          Recompute Live Benchmarks
        </button>
      </div>

      {/* 4-Column Quantified KPI Strip */}
      <section aria-label="Headline delta metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {snapshot.summaryKpis.map((kpi) => (
          <div
            key={kpi.label}
            className="border border-[#3D3100] bg-[#090803] px-4 py-3.5"
          >
            <div className="text-xs text-[#A88E38]">{kpi.label}</div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#FFEE00]">
              {kpi.value}
            </div>
            <div className="mt-1 font-mono-tabular text-xs text-[#CCA300]">
              {kpi.delta}
            </div>
          </div>
        ))}
      </section>

      {/* Primary Charts Row: Ergodic State Walk + 6-Axis Calibration Radar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Chart 1: Dual-Curve Ergodic State Transport */}
        <section
          aria-label="Ergodic state walk comparison chart"
          className="flex flex-col justify-between border border-[#3D3100] bg-[#090803] p-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#292100] pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#FFD700]">
                01. Ergodic State Transport (500-Step Walk · Issue #2885)
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 font-mono-tabular text-xs">
                <span className="text-[#FFEE00]">● NEMESIS E8 Weyl (&gt;&gt; 2)</span>
                <span className="text-[#3D3100]">·</span>
                <span className="text-[#A88E38]">▲ Standard r4 K16-R Collapse</span>
              </div>
            </div>

            {activePoint && (
              <div
                data-testid="ergodic-crosshair-readout"
                className="border border-[#3D3100] bg-black px-3 py-1.5 font-mono-tabular text-xs"
              >
                <span className="text-[#A88E38]">Step {activePoint.step}: </span>
                <strong className="text-[#FFEE00]">{activePoint.nemesisRoots} E8</strong>
                <span className="mx-1.5 text-[#A88E38]">vs</span>
                <strong className="text-[#CCA300]">{activePoint.r4Cells} cells</strong>
                <span className="ml-2 text-[#A88E38]">
                  ({(activePoint.nemesisRoots / Math.max(1, activePoint.r4Cells)).toFixed(1)}x)
                </span>
              </div>
            )}
          </div>

          <div className="mt-4">
            <svg
              viewBox={`0 0 ${ergW} ${ergH}`}
              className="w-full select-none"
              role="img"
              aria-label="Dual-curve chart showing NEMESIS visiting over 190 of 240 E8 roots while standard r4 K16-R collapses to 20 cells"
            >
              <defs>
                <linearGradient id="ergodic-gold-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFEE00" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#FFD700" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines (0, 60, 120, 180, 240 roots) */}
              {[0, 60, 120, 180, 240].map((tick) => {
                const y = mapErgY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={ergPad.left}
                      y1={y}
                      x2={ergW - ergPad.right}
                      y2={y}
                      stroke={tick === 240 ? '#5C4800' : '#1E1800'}
                      strokeDasharray={tick === 240 ? '3 3' : undefined}
                      strokeWidth="1"
                    />
                    <text
                      x={ergPad.left - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#A88E38"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* X-axis step labels */}
              {[0, 4, 9, 14, 19].map((idx) => {
                const pt = snapshot.ergodicSeries[idx];
                if (!pt) return null;
                const x = mapErgX(idx, snapshot.ergodicSeries.length);
                return (
                  <text
                    key={idx}
                    x={x}
                    y={ergH - 8}
                    textAnchor="middle"
                    fill="#A88E38"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    Step {pt.step}
                  </text>
                );
              })}

              {/* Area + Solid NEMESIS Curve */}
              <path d={nemesisAreaPath} fill="url(#ergodic-gold-fill)" />
              <path
                d={nemesisPath}
                fill="none"
                stroke="#FFEE00"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />

              {/* Dashed Standard r4 K16-R Collapse Curve */}
              <path
                d={r4Path}
                fill="none"
                stroke="#A88E38"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />

              {/* Active Vertical Crosshair */}
              {activePoint && (
                <g>
                  <line
                    x1={mapErgX(hoveredErgodicIdx, snapshot.ergodicSeries.length)}
                    y1={ergPad.top}
                    x2={mapErgX(hoveredErgodicIdx, snapshot.ergodicSeries.length)}
                    y2={ergPad.top + ergInnerH}
                    stroke="#CCA300"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={mapErgX(hoveredErgodicIdx, snapshot.ergodicSeries.length)}
                    cy={mapErgY(activePoint.nemesisRoots)}
                    r="4.5"
                    fill="#FFEE00"
                    stroke="#000000"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={mapErgX(hoveredErgodicIdx, snapshot.ergodicSeries.length)}
                    cy={mapErgY(activePoint.r4Cells)}
                    r="3.8"
                    fill="#A88E38"
                    stroke="#000000"
                    strokeWidth="1.2"
                  />
                </g>
              )}

              {/* Interactive Hit Targets for each 25-step checkpoint */}
              {snapshot.ergodicSeries.map((pt, idx) => {
                const sliceW = ergInnerW / Math.max(1, snapshot.ergodicSeries.length);
                const x = mapErgX(idx, snapshot.ergodicSeries.length) - sliceW / 2;
                return (
                  <rect
                    key={pt.step}
                    x={Math.max(ergPad.left, x)}
                    y={ergPad.top}
                    width={sliceW}
                    height={ergInnerH}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredErgodicIdx(idx)}
                    onClick={() => setHoveredErgodicIdx(idx)}
                  />
                );
              })}
            </svg>
          </div>

          <p className="mt-2 font-mono-tabular text-xs text-[#CCA300]">
            Standard r4 K16-R stalls at {snapshot.finalR4Plateau} recurring cells while exact Weyl bit-shift reflections cover {snapshot.finalNemesisRoots}/240 E8 roots ({((snapshot.finalNemesisRoots / 240) * 100).toFixed(1)}%).
          </p>
        </section>

        {/* Chart 2: 6-Axis Architectural Radar Calibration */}
        <section
          aria-label="Six axis architectural radar comparison"
          className="flex flex-col justify-between border border-[#3D3100] bg-[#090803] p-5 lg:col-span-5"
        >
          <div className="border-b border-[#292100] pb-3">
            <h2 className="font-display text-base font-bold text-[#FFD700]">
              02. System Architecture Calibration Profile
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono-tabular text-xs">
              <span className="text-[#FFEE00]">● NEMESIS-R256</span>
              <span className="text-[#3D3100]">·</span>
              <span className="text-[#A88E38]">▲ Standard uor-r4</span>
            </div>
          </div>

          <div className="my-2 flex flex-col items-center justify-center gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <svg
              viewBox={`0 0 ${radW} ${radH}`}
              className="h-[225px] w-full max-w-[330px] shrink-0 select-none"
              role="img"
              aria-label="Radar polygon comparing NEMESIS-R256 against standard uor-r4 across 6 architectural metrics"
            >
              {/* Concentric Hexagonal Rings (25%, 50%, 75%, 100%) */}
              {[25, 50, 75, 100].map((ring) => {
                const pts = snapshot.radarAxes
                  .map((_, i) => {
                    const p = radarPoint(i, ring);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={ring}
                    points={pts}
                    fill="none"
                    stroke={ring === 100 ? '#3D3100' : '#1E1800'}
                    strokeWidth="1"
                  />
                );
              })}

              {/* Radial Spokes + Outer Labels (directional anchor prevents polygon overlap) */}
              {snapshot.radarAxes.map((ax, i) => {
                const outer = radarPoint(i, 100);
                const labelPos = radarPoint(i, 114);
                const anchor: 'start' | 'middle' | 'end' =
                  labelPos.cos > 0.2 ? 'start' : labelPos.cos < -0.2 ? 'end' : 'middle';
                const labelY =
                  labelPos.sin < -0.7 ? labelPos.y - 4 : labelPos.sin > 0.7 ? labelPos.y + 10 : labelPos.y + 3;
                const selected = i === activeRadarIdx;
                return (
                  <g key={ax.axis}>
                    <line
                      x1={radCx}
                      y1={radCy}
                      x2={outer.x}
                      y2={outer.y}
                      stroke={selected ? '#CCA300' : '#292100'}
                      strokeWidth={selected ? '1.4' : '1'}
                    />
                    <text
                      x={labelPos.x}
                      y={labelY}
                      textAnchor={anchor}
                      fill={selected ? '#FFEE00' : '#A88E38'}
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={selected ? '700' : '500'}
                      className="cursor-pointer"
                      onClick={() => setActiveRadarIdx(i)}
                    >
                      {ax.axis}
                    </text>
                  </g>
                );
              })}

              {/* Standard r4 Polygon */}
              <polygon
                points={r4RadarPoly}
                fill="rgba(168, 142, 56, 0.14)"
                stroke="#A88E38"
                strokeWidth="1.6"
                strokeDasharray="4 3"
              />

              {/* NEMESIS-R256 Polygon */}
              <polygon
                points={nemesisRadarPoly}
                fill="rgba(255, 215, 0, 0.20)"
                stroke="#FFEE00"
                strokeWidth="2.2"
              />

              {/* Clickable Vertex Markers */}
              {snapshot.radarAxes.map((ax, i) => {
                const pNem = radarPoint(i, ax.nemesisScore);
                return (
                  <circle
                    key={ax.axis}
                    cx={pNem.x}
                    cy={pNem.y}
                    r={i === activeRadarIdx ? 4.8 : 3.2}
                    fill="#FFEE00"
                    stroke="#000000"
                    strokeWidth="1.2"
                    className="cursor-pointer"
                    onClick={() => setActiveRadarIdx(i)}
                  />
                );
              })}
            </svg>

            {/* Axis Breakdown List */}
            <div className="w-full space-y-1.5 font-mono-tabular text-xs">
              {snapshot.radarAxes.map((ax, i) => {
                const selected = i === activeRadarIdx;
                return (
                  <button
                    key={ax.axis}
                    type="button"
                    onClick={() => setActiveRadarIdx(i)}
                    className={`flex w-full items-center justify-between gap-2 border px-2.5 py-1.5 text-left transition-colors ${
                      selected
                        ? 'border-[#FFD700] bg-[#161202] text-[#FFEE00]'
                        : 'border-[#292100] bg-black text-[#CCA300] hover:border-[#5C4800]'
                    }`}
                  >
                    <span className="truncate">{ax.axis}</span>
                    <span className="whitespace-nowrap shrink-0 text-[11px]">
                      {ax.nemesisValue}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#292100] pt-2.5 font-mono-tabular text-xs text-[#D8CFA8]">
            <span className="text-[#A88E38]">{activeRadarAxis.axis}: </span>
            <strong className="text-[#FFEE00]">{activeRadarAxis.nemesisValue}</strong>
            <span className="mx-1.5 text-[#A88E38]">vs</span>
            <span className="text-[#CCA300]">{activeRadarAxis.r4Value}</span>
          </div>
        </section>
      </div>

      {/* Secondary Graphs Row: Spec Linter Defect Reduction + Tower Climb & Memory */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Chart 3: Spec Ambiguity & Defect Reduction Graph */}
        <section
          aria-label="UOR-STE1 specification defect comparison chart"
          className="border border-[#3D3100] bg-[#090803] p-5 lg:col-span-6"
        >
          <div className="border-b border-[#292100] pb-3">
            <h2 className="font-display text-base font-bold text-[#FFD700]">
              03. Specification Defect Audit (Standard r4 vs. ASD-100 vs. UOR-STE1)
            </h2>
            <p className="mt-1 font-mono-tabular text-xs text-[#A88E38]">
              Live stacked counts across structural, POS collision, weak modal, &amp; passive actor rules.
            </p>
          </div>

          <div className="mt-4 space-y-3.5">
            {snapshot.specComparisons.map((item) => {
              const maxDefects = 16;
              const structuralCount = Math.max(
                0,
                item.uorSte1Defects - item.posCollisions - item.weakModals - item.passiveVoice
              );
              const barPct = (count: number) => `${Math.min(100, (count / maxDefects) * 100)}%`;

              return (
                <div key={item.presetId} className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono-tabular text-xs">
                    <span className="font-semibold text-[#F5F0D8]">{item.label}</span>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-[#A88E38]">ASD: {item.asdDefects}</span>
                      <span className="text-[#3D3100]">·</span>
                      <span className={item.uorSte1Defects === 0 ? 'font-bold text-[#FFEE00]' : 'font-bold text-[#FFD700]'}>
                        UOR-STE1: {item.uorSte1Defects} defects
                      </span>
                      <span className="text-[#3D3100]">·</span>
                      <span className="text-[#CCA300]">{item.actorCoveragePct}% actor</span>
                    </div>
                  </div>

                  {/* Stacked Horizontal Bar */}
                  <div className="flex h-4 w-full overflow-hidden border border-[#292100] bg-black">
                    {item.uorSte1Defects === 0 ? (
                      <div className="flex h-full w-full items-center px-2 font-mono-tabular text-[10px] text-[#FFEE00]">
                        0 HARD DEFECTS · 100% DISJOINT LEXICON
                      </div>
                    ) : (
                      <>
                        {structuralCount > 0 && (
                          <div
                            title={`Structural / Verb: ${structuralCount}`}
                            style={{ width: barPct(structuralCount) }}
                            className="h-full bg-[#A88E38]"
                          />
                        )}
                        {item.posCollisions > 0 && (
                          <div
                            title={`POS Collisions: ${item.posCollisions}`}
                            style={{ width: barPct(item.posCollisions) }}
                            className="h-full bg-[#CCA300]"
                          />
                        )}
                        {item.weakModals > 0 && (
                          <div
                            title={`Weak Modals: ${item.weakModals}`}
                            style={{ width: barPct(item.weakModals) }}
                            className="h-full bg-[#FFD700]"
                          />
                        )}
                        {item.passiveVoice > 0 && (
                          <div
                            title={`Passive Voice: ${item.passiveVoice}`}
                            style={{ width: barPct(item.passiveVoice) }}
                            className="h-full bg-[#FFEE00]"
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-4 border-t border-[#292100] pt-3 font-mono-tabular text-[11px] text-[#A88E38]">
            <span><strong className="text-[#A88E38]">■</strong> Structural / Contract Verb</span>
            <span><strong className="text-[#CCA300]">■</strong> POS Collision</span>
            <span><strong className="text-[#FFD700]">■</strong> Weak Modal</span>
            <span><strong className="text-[#FFEE00]">■</strong> Passive Voice</span>
          </div>
        </section>

        {/* Chart 4: 1D->256D Tower Norm Growth + CUDA Memory Profile */}
        <section
          aria-label="Cayley-Dickson tower growth and CUDA memory profile"
          className="flex flex-col justify-between border border-[#3D3100] bg-[#090803] p-5 lg:col-span-6"
        >
          <div>
            <div className="border-b border-[#292100] pb-3">
              <h2 className="font-display text-base font-bold text-[#FFD700]">
                04. Cayley-Dickson Tower Growth (1D → 256D) &amp; Memory Cap
              </h2>
              <p className="mt-1 font-mono-tabular text-xs text-[#A88E38]">
                Monotonic integer norm^2 across the 8D→16D Hopf barrier vs flat 8D r4 ceiling.
              </p>
            </div>

            {/* 9-Rung Tower Chart */}
            <div className="mt-4 grid grid-cols-9 items-end gap-1.5 border border-[#292100] bg-black px-3 pb-2 pt-4">
              {snapshot.towerSeries.map((rung) => {
                const logH = (Math.log2(Math.max(1, rung.normSq)) / maxLogNorm) * 100;
                const heightPct = Math.max(14, Math.round(logH));
                return (
                  <div key={rung.order} className="flex flex-col items-center gap-1">
                    <span className="font-mono-tabular text-[10px] text-[#CCA300]">
                      {rung.normSq}
                    </span>
                    <div className="flex h-28 w-full items-end">
                      <div
                        title={`${rung.dimLabel} (${rung.barrierLabel}): ||x||^2 = ${rung.normSq}`}
                        style={{ height: `${heightPct}%` }}
                        className={`w-full border-t border-[#FFEE00] ${
                          rung.order === 3
                            ? 'bg-[#FFEE00]'
                            : rung.r4Reachable
                              ? 'bg-[#CCA300]/80'
                              : 'bg-[#FFD700]'
                        }`}
                      />
                    </div>
                    <span
                      className={`font-mono-tabular text-[10px] font-semibold ${
                        rung.order >= 4 ? 'text-[#FFEE00]' : 'text-[#A88E38]'
                      }`}
                    >
                      {rung.dimLabel}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono-tabular text-[11px] text-[#A88E38]">
              <span>1D–8D: Base Division Zone</span>
              <span className="text-[#FFEE00]">16D–256D: Mock Theta Verified Cone (Zero-Divisor Safe)</span>
            </div>
          </div>

          {/* Chart 5: Kernel Memory Profile */}
          <div className="mt-5 border-t border-[#292100] pt-4">
            <div className="mb-2.5 font-mono-tabular text-xs font-semibold text-[#FFD700]">
              05. Kernel Memory Footprint vs. 48 KB CUDA Ceiling
            </div>
            <div className="space-y-2.5">
              {snapshot.memoryProfile.map((mem) => {
                const widthPct = Math.max(3.5, Math.min(100, (mem.bytesKb / 192) * 100));
                return (
                  <div key={mem.label} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 font-mono-tabular text-xs">
                      <span className={mem.highlight ? 'font-bold text-[#FFEE00]' : 'text-[#CCA300]'}>
                        {mem.label}
                      </span>
                      <span className="font-bold text-[#F5F0D8] whitespace-nowrap shrink-0">
                        {mem.bytesKb.toFixed(2)} KB
                      </span>
                    </div>
                    <div className="h-3 w-full border border-[#292100] bg-black">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={mem.highlight ? 'h-full bg-[#FFEE00]' : 'h-full bg-[#5C4800]'}
                      />
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[#A88E38]">{mem.detail}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Exhaustive 8-Pillar Side-by-Side Comparison Matrix */}
      <section aria-label="Detailed uor-r4 overhaul pillars" className="border border-[#3D3100] bg-[#090803] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292100] pb-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#FFD700]">
              Complete Architectural Delta (8 Overhaul Pillars)
            </h2>
            <p className="mt-0.5 text-xs text-[#CCA300]">
              Point-by-point engineering upgrades replacing standard uor-r4 bottlenecks.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter improvements by subsystem">
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-[#FFD700] bg-[#FFD700] text-black font-bold'
                      : 'border-[#3D3100] bg-black text-[#CCA300] hover:border-[#FFD700] hover:text-[#FFD700]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredPillars.map((pillar) => {
            const target = CATEGORY_TARGET_VIEW[pillar.category];
            return (
              <article
                key={pillar.id}
                data-testid={`delta-pillar-${pillar.id}`}
                className="flex flex-col justify-between border border-[#292100] bg-black p-4"
              >
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3 className="font-display text-base font-bold text-[#FFD700]">
                      {pillar.index}. {pillar.title}
                    </h3>
                    <span className="font-mono-tabular text-xs text-[#A88E38] whitespace-nowrap shrink-0">
                      {pillar.targetIssue}
                    </span>
                  </div>

                  <div className="mt-2 border-y border-[#1E1800] py-2 font-mono-tabular text-xs font-semibold text-[#FFEE00]">
                    {pillar.quantifiedGain}
                  </div>

                  <dl className="mt-3 space-y-2 text-xs">
                    <div>
                      <dt className="font-mono-tabular text-[11px] text-[#A88E38]">
                        ▲ Standard uor-r4 Baseline
                      </dt>
                      <dd className="mt-0.5 text-[#D8CFA8]">{pillar.r4Baseline}</dd>
                    </div>
                    <div>
                      <dt className="font-mono-tabular text-[11px] text-[#FFD700]">
                        ● NEMESIS-R256 Upgrade
                      </dt>
                      <dd className="mt-0.5 text-[#F5F0D8]">{pillar.nemesisUpgrade}</dd>
                    </div>
                    <div>
                      <dt className="font-mono-tabular text-[11px] text-[#A88E38]">
                        Exact Mechanism
                      </dt>
                      <dd className="mt-0.5 text-[#CCA300]">{pillar.mechanism}</dd>
                    </div>
                  </dl>
                </div>

                {onNavigate && (
                  <div className="mt-3 flex justify-end border-t border-[#1E1800] pt-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(target.view)}
                      className="border border-[#3D3100] bg-[#090803] px-3 py-1 text-xs text-[#FFD700] hover:border-[#FFD700]"
                    >
                      {target.cta}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
