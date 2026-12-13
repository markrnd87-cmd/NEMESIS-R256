import React, { useMemo, useState } from 'react';
import {
  cdAssociatorL1,
  cdCommutatorL1,
  FANO_QR7_LINES,
  generate24CellUnits,
  generate240E8Roots,
  GoldenInt,
  goldenMul,
  moufangBindAndRecover,
  Oct8,
} from '../engine/cayleyDickson';
import { RIG_PART_CATALOG } from '../engine/ninjaRig';

export const AlgebraExplorerView: React.FC = () => {
  const [selectedRootIdx, setSelectedRootIdx] = useState(0);
  const [phiA1, setPhiA1] = useState(2);
  const [phiB1, setPhiB1] = useState(1);
  const [phiA2, setPhiA2] = useState(1);
  const [phiB2, setPhiB2] = useState(3);
  const [rigFilter, setRigFilter] = useState<string>('All');

  const e8Roots = useMemo(() => generate240E8Roots(), []);
  const cell24Units = useMemo(() => generate24CellUnits(), []);

  const activeRoot = e8Roots[selectedRootIdx] ?? e8Roots[0];
  const sampleFact: Oct8 = [5, -3, 7, 2, -8, 4, -1, 6];
  const moufang = useMemo(() => moufangBindAndRecover(activeRoot, sampleFact), [activeRoot]);

  const g1: GoldenInt = { a: phiA1, b: phiB1 };
  const g2: GoldenInt = { a: phiA2, b: phiB2 };
  const gProd = goldenMul(g1, g2);

  // Commutator & Associator witness in 4D and 8D
  const comm4d = cdCommutatorL1(
    { order: 2, coords: [0, 1, 0, 0] },
    { order: 2, coords: [0, 0, 1, 0] }
  );
  const assoc8d = cdAssociatorL1(
    { order: 3, coords: [0, 1, 0, 0, 0, 0, 0, 0] },
    { order: 3, coords: [0, 0, 1, 0, 0, 0, 0, 0] },
    { order: 3, coords: [0, 0, 0, 0, 1, 0, 0, 0] }
  );

  const rigGroups = ['All', 'Hair & Headband', 'Face & Jelly Eyes', 'Cloak & Tunic', 'Limbs & Hands', 'Legs & Footwear', 'Fano Jutsu Effect'];
  const filteredParts = rigFilter === 'All'
    ? RIG_PART_CATALOG
    : RIG_PART_CATALOG.filter((p) => p.group === rigFilter);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-6 py-6">
      <div className="border-b border-[#3D3100] pb-4">
        <h1 className="font-display text-2xl font-bold text-[#FFD700]">
          Cayley-Dickson & Exceptional Lattice Explorer
        </h1>
        <p className="mt-1 text-sm text-[#CCA300]">
          Inspect exact integer arithmetic across the 24-Cell ({cell24Units.length} Hurwitz units), 600-Cell Golden Ring Z[phi], 240 E8 Octavian roots, Fano QR(7) lines, and the 43-part masked Ninja rig bindings.
        </p>
      </div>

      {/* Top Row: GoldenInt Calculator + Moufang E8 Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="border border-[#3D3100] bg-[#090803] p-5">
          <h2 className="font-display text-base font-bold text-[#FFD700]">
            01. Exact 600-Cell Golden Ring Z[phi] Calculator (phi^2 = phi + 1)
          </h2>
          <p className="mt-1 text-xs text-[#CCA300]">
            Zero floating-point numbers: all 120 Icosian vertices and Moreno Hopf lifts multiply via (a + b*phi)(c + d*phi).
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4 font-mono-tabular text-xs">
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[#A88E38]">Factor X (a + b*phi)</div>
              <div className="mt-2 flex items-center gap-2">
                <label className="text-[#CCA300]">
                  a
                  <input
                    type="number"
                    value={phiA1}
                    onChange={(e) => setPhiA1(Number(e.target.value) || 0)}
                    className="ml-1.5 w-16 border border-[#3D3100] bg-[#090803] px-2 py-1 text-[#FFD700]"
                  />
                </label>
                <label className="text-[#CCA300]">
                  b
                  <input
                    type="number"
                    value={phiB1}
                    onChange={(e) => setPhiB1(Number(e.target.value) || 0)}
                    className="ml-1.5 w-16 border border-[#3D3100] bg-[#090803] px-2 py-1 text-[#FFD700]"
                  />
                </label>
              </div>
            </div>

            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[#A88E38]">Factor Y (c + d*phi)</div>
              <div className="mt-2 flex items-center gap-2">
                <label className="text-[#CCA300]">
                  c
                  <input
                    type="number"
                    value={phiA2}
                    onChange={(e) => setPhiA2(Number(e.target.value) || 0)}
                    className="ml-1.5 w-16 border border-[#3D3100] bg-[#090803] px-2 py-1 text-[#FFD700]"
                  />
                </label>
                <label className="text-[#CCA300]">
                  d
                  <input
                    type="number"
                    value={phiB2}
                    onChange={(e) => setPhiB2(Number(e.target.value) || 0)}
                    className="ml-1.5 w-16 border border-[#3D3100] bg-[#090803] px-2 py-1 text-[#FFD700]"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="mt-4 border border-[#3D3100] bg-black p-3 font-mono-tabular text-xs">
            <div className="text-[#A88E38]">Exact Integer Product X * Y in Z[phi]</div>
            <div className="mt-1 text-base font-bold text-[#FFEE00]">
              ({phiA1} + {phiB1}*phi) * ({phiA2} + {phiB2}*phi) = {gProd.a} + {gProd.b}*phi
            </div>
            <div className="mt-2 text-[#CCA300]">
              Live Witnesses: 4D Commutator ||[e1,e2]||_1 = {comm4d} · 8D Associator ||[e1,e2,e4]||_1 = {assoc8d}
            </div>
          </div>
        </section>

        <section className="border border-[#3D3100] bg-[#090803] p-5">
          <h2 className="font-display text-base font-bold text-[#FFD700]">
            02. E8 Root Moufang Inversion & Fano QR(7) Table
          </h2>
          <p className="mt-1 text-xs text-[#CCA300]">
            Select any of the 240 E8 Octavian integer roots (norm^2 = 8) to inspect single-step `&gt;&gt; 3` KV recovery.
          </p>

          <div className="mt-4 flex items-center gap-4">
            <label htmlFor="e8-root-slider" className="font-mono-tabular text-xs text-[#FFD700] whitespace-nowrap">
              E8 Root #{selectedRootIdx}
            </label>
            <input
              id="e8-root-slider"
              type="range"
              min={0}
              max={239}
              value={selectedRootIdx}
              onChange={(e) => setSelectedRootIdx(Number(e.target.value))}
              className="flex-1 accent-[#FFD700]"
            />
          </div>

          <div className="mt-4 space-y-2 border border-[#292100] bg-black p-3 font-mono-tabular text-xs">
            <div>
              <span className="text-[#A88E38]">Root r: </span>
              <span className="text-[#FFD700]">[{activeRoot.join(', ')}]</span>
            </div>
            <div>
              <span className="text-[#A88E38]">Planted v: </span>
              <span className="text-[#F5F0D8]">[{sampleFact.join(', ')}]</span>
            </div>
            <div>
              <span className="text-[#A88E38]">Bound B = r * v: </span>
              <span className="text-[#CCA300]">[{moufang.bound.join(', ')}]</span>
            </div>
            <div>
              <span className="text-[#A88E38]">Unbound (r* * B) &gt;&gt; 3: </span>
              <span className="font-bold text-[#FFEE00]">[{moufang.recovered.join(', ')}]</span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 font-mono-tabular text-[11px]">
            {FANO_QR7_LINES.map((line, i) => (
              <div key={i} className="border border-[#292100] bg-black px-1.5 py-1 text-center text-[#FFD700]">
                L{i}: {line.join('·')}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom: 48-Part Ninja Rig Algebraic Telemetry Catalog */}
      <section className="border border-[#3D3100] bg-[#090803] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#292100] pb-3">
          <h2 className="font-display text-base font-bold text-[#FFD700]">
            03. 43-Part Masked Live2D Ninja Rig Binding Catalog
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {rigGroups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setRigFilter(g)}
                className={`border px-2.5 py-1 text-xs whitespace-nowrap shrink-0 ${
                  rigFilter === g
                    ? 'border-[#FFD700] bg-[#FFD700] text-black font-bold'
                    : 'border-[#3D3100] bg-black text-[#CCA300] hover:border-[#FFD700]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filteredParts.map((part) => (
            <div
              key={part.id}
              className="flex items-baseline justify-between gap-2 border border-[#292100] bg-black px-3 py-2 text-xs"
            >
              <div className="truncate">
                <span className="font-mono-tabular font-bold text-[#FFEE00]">
                  {String(part.id).padStart(2, '0')}
                </span>
                <span className="ml-2 font-medium text-[#F5F0D8]">{part.name}</span>
              </div>
              <span className="font-mono-tabular text-[11px] text-[#CCA300] shrink-0">
                {part.algebraicDriver}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
