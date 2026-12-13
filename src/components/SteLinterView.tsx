import React, { useMemo, useState } from 'react';
import { analyzeTextWithSte, STE_BENCHMARK_PRESETS } from '../engine/steLinter';

export const SteLinterView: React.FC = () => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(STE_BENCHMARK_PRESETS[0].id);
  const [text, setText] = useState<string>(STE_BENCHMARK_PRESETS[0].text);

  const report = useMemo(() => analyzeTextWithSte(text), [text]);

  const handleSelectPreset = (id: string) => {
    const found = STE_BENCHMARK_PRESETS.find((p) => p.id === id);
    if (found) {
      setSelectedPresetId(found.id);
      setText(found.text);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-6 py-6">
      <div className="border-b border-[#3D3100] pb-4">
        <h1 className="font-display text-2xl font-bold text-[#FFD700]">
          UOR-STE1 vs ASD-STE100 Specification Analyzer
        </h1>
        <p className="mt-1 text-sm text-[#CCA300]">
          Deterministic audit over uor.ste1.core rules (POS disjointness, contract-verb disambiguation, weak-modal rejection, and Rule 8.1 semicolons) on live uor-r4 control prose.
        </p>
      </div>

      {/* Preset Selector Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {STE_BENCHMARK_PRESETS.map((preset) => {
          const active = preset.id === selectedPresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`border px-3 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#FFD700] bg-[#FFD700] text-black font-bold'
                  : 'border-[#3D3100] bg-[#090803] text-[#CCA300] hover:border-[#FFD700] hover:text-[#FFD700]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Split Editor + Live Audit Report */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="flex flex-col border border-[#3D3100] bg-[#090803] p-4 lg:col-span-6">
          <label htmlFor="ste-editor" className="text-xs font-semibold text-[#FFD700]">
            Control Prose Input (Editable)
          </label>
          <textarea
            id="ste-editor"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            className="mt-2 flex-1 resize-y border border-[#3D3100] bg-black p-3 font-mono-tabular text-xs leading-relaxed text-[#F5F0D8] focus:border-[#FFD700] focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap gap-4 font-mono-tabular text-xs text-[#A88E38]">
            <span>Words: {report.totalWords} ({report.maskedWords} masked)</span>
            <span>·</span>
            <span>Sentences: {report.sentences}</span>
            <span>·</span>
            <span>Max length: {report.maxSentenceWords}w</span>
            <span>·</span>
            <span>FKGL: Grade {report.fkglGrade}</span>
          </div>
        </section>

        <section className="flex flex-col gap-4 border border-[#3D3100] bg-[#090803] p-4 lg:col-span-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 font-mono-tabular">
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[11px] text-[#A88E38]">ASD-STE100 Defects</div>
              <div data-testid="asd-defect-count" className="mt-1 text-2xl font-bold text-[#CCA300]">
                {report.asdHardDefects}
              </div>
            </div>
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[11px] text-[#A88E38]">UOR-STE1 Defects</div>
              <div data-testid="uor-ste1-defect-count" className="mt-1 text-2xl font-bold text-[#FFEE00]">
                {report.uorSte1HardDefects}
              </div>
            </div>
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[11px] text-[#A88E38]">POS Collisions</div>
              <div className="mt-1 text-2xl font-bold text-[#FFD700]">
                {report.posCollisions}
              </div>
            </div>
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[11px] text-[#A88E38]">Contract Verb Issues</div>
              <div className="mt-1 text-2xl font-bold text-[#FFD700]">
                {report.contractVerbIssues}
              </div>
            </div>
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[11px] text-[#A88E38]">Weak Modals</div>
              <div className="mt-1 text-2xl font-bold text-[#FFD700]">
                {report.weakModals}
              </div>
            </div>
            <div className="border border-[#292100] bg-black p-3">
              <div className="text-[11px] text-[#A88E38]">Actor Coverage</div>
              <div className="mt-1 text-2xl font-bold text-[#FFEE00]">
                {report.actorCoveragePct}%
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto border border-[#292100] bg-black p-3 max-h-[260px]">
            <h2 className="font-display text-xs font-bold text-[#FFD700]">
              Rule Findings ({report.findings.length})
            </h2>
            {report.findings.length === 0 ? (
              <p className="mt-3 font-mono-tabular text-xs text-[#FFEE00]">
                ● 0 defects: passes both ASD-STE100 structural rules and UOR-STE1 uor.ste1.core LexLean grammar.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {report.findings.map((f, idx) => (
                  <li key={idx} className="border-b border-[#1E1800] pb-2 font-mono-tabular text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#FFEE00]">{f.rule}</span>
                      <span className="text-[#A88E38]">
                        L{f.line} · {f.engine}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[#D8CFA8]">{f.message}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
