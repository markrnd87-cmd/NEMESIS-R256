import React from 'react';
import { SimulationResult } from '../engine/simulations';

interface SimulationsViewProps {
  readonly results: readonly SimulationResult[];
  readonly onRerunAll: () => void;
  readonly onRunSingle: (id: SimulationResult['id']) => void;
}

export const SimulationsView: React.FC<SimulationsViewProps> = ({
  results,
  onRerunAll,
  onRunSingle,
}) => {
  const passCount = results.filter((r) => r.passed).length;
  const totalTime = results.reduce((s, r) => s + r.durationMs, 0).toFixed(2);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#3D3100] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#FFD700]">
            End-to-End Integer Simulation Suite
          </h1>
          <p className="mt-1 text-sm text-[#CCA300]">
            Real-time in-browser execution of all five NEMESIS-R256 algebraic verification tests against uor-r4 gates.
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div className="font-mono-tabular text-xs text-[#A88E38]">
            <span>Passed: </span>
            <strong className="text-[#FFEE00]">{passCount} / {results.length}</strong>
            <span className="mx-2 text-[#3D3100]">·</span>
            <span>Elapsed: </span>
            <strong className="text-[#FFD700]">{totalTime} ms</strong>
          </div>
          <button
            type="button"
            onClick={onRerunAll}
            className="border border-[#FFD700] bg-[#FFD700] px-4 py-2 text-xs font-bold text-black whitespace-nowrap shrink-0 hover:bg-[#FFEE00]"
          >
            Re-Run All 5 Simulations
          </button>
        </div>
      </div>

      {/* Simulation Result Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {results.map((sim) => (
          <article
            key={sim.id}
            data-testid={`sim-card-${sim.id}`}
            className="flex flex-col justify-between border border-[#3D3100] bg-[#090803] p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono-tabular text-xs text-[#A88E38]">
                    {sim.targetGate} · {sim.durationMs} ms
                  </div>
                  <h2 className="mt-1 font-display text-base font-bold text-[#FFD700]">
                    {sim.title}
                  </h2>
                </div>
                <span
                  className={`font-mono-tabular text-xs font-bold whitespace-nowrap shrink-0 ${
                    sim.passed ? 'text-[#FFEE00]' : 'text-[#CCA300]'
                  }`}
                >
                  {sim.passed ? '● PASS' : '✖ FAIL'}
                </span>
              </div>

              <div className="mt-3 border-y border-[#292100] py-2.5 font-mono-tabular text-sm font-semibold text-[#F5F0D8]">
                {sim.primaryMetric}
              </div>

              <p className="mt-2.5 text-xs text-[#CCA300]">
                Baseline comparison: {sim.baselineComparison}
              </p>

              <ul className="mt-3 space-y-1.5 text-xs text-[#D8CFA8]">
                {sim.details.map((d, idx) => (
                  <li key={idx} className="font-mono-tabular">
                    {idx + 1}. {d}
                  </li>
                ))}
              </ul>

              {sim.chartData && sim.chartData.length > 0 && (
                <div className="mt-4">
                  <div className="mb-1.5 font-mono-tabular text-[11px] text-[#A88E38]">
                    {sim.id === 'sim3'
                      ? 'E8 Root Coverage Trajectory (25-step intervals up to 500 steps)'
                      : 'Monotonic Norm^2 Trace (1D -> 256D Octeract)'}
                  </div>
                  <div className="flex h-16 items-end gap-1 border border-[#292100] bg-black p-2">
                    {sim.chartData.map((val, idx) => {
                      const max = Math.max(...sim.chartData!);
                      const hPct = Math.max(8, Math.round((val / max) * 100));
                      return (
                        <div
                          key={idx}
                          title={`${val}`}
                          style={{ height: `${hPct}%` }}
                          className="flex-1 bg-[#FFD700]/85 transition-opacity hover:bg-[#FFEE00]"
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end border-t border-[#292100] pt-3">
              <button
                type="button"
                onClick={() => onRunSingle(sim.id)}
                className="border border-[#3D3100] bg-black px-3 py-1.5 text-xs text-[#FFD700] hover:border-[#FFD700]"
              >
                Run {sim.id.toUpperCase()} Again
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
