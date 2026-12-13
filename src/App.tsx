/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AlgebraExplorerView } from './components/AlgebraExplorerView';
import { R4DeltaView } from './components/R4DeltaView';
import { SimulationsView } from './components/SimulationsView';
import { SteLinterView } from './components/SteLinterView';
import { StudioCanvasStage } from './components/StudioCanvasStage';
import { AppView, TopBar } from './components/TopBar';
import {
  runAllSimulations,
  runSim1D94Gate0,
  runSim2Issue2855,
  runSim3E8WeylWalk,
  runSim4OcteractClimb,
  runSim5RigAndSte1,
  SimulationResult,
} from './engine/simulations';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('studio');
  const [simResults, setSimResults] = useState<readonly SimulationResult[]>(() => runAllSimulations());

  const handleRunAllTests = () => {
    setSimResults(runAllSimulations());
    setActiveView('simulations');
  };

  const handleRunSingle = (id: SimulationResult['id']) => {
    const runners: Record<SimulationResult['id'], () => SimulationResult> = {
      sim1: runSim1D94Gate0,
      sim2: runSim2Issue2855,
      sim3: runSim3E8WeylWalk,
      sim4: runSim4OcteractClimb,
      sim5: runSim5RigAndSte1,
    };
    const updated = runners[id]();
    setSimResults((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  return (
    <div className="min-h-screen bg-black text-[#F5F0D8]" data-active-view={activeView}>
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onRunAllTests={handleRunAllTests}
      />

      <main>
        {activeView === 'studio' && <StudioCanvasStage />}
        {activeView === 'simulations' && (
          <SimulationsView
            results={simResults}
            onRerunAll={() => setSimResults(runAllSimulations())}
            onRunSingle={handleRunSingle}
          />
        )}
        {activeView === 'algebra' && <AlgebraExplorerView />}
        {activeView === 'linter' && <SteLinterView />}
        {activeView === 'delta' && <R4DeltaView onNavigate={setActiveView} />}
      </main>
    </div>
  );
}
