import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  e8WeylReflect,
  FANO_QR7_LINES,
  generate240E8Roots,
  moufangBindAndRecover,
  Oct8,
} from '../engine/cayleyDickson';
import {
  evaluateTurnAction,
  MOCK_F3_24CELL,
  MOCK_F5_600CELL,
  MOCK_F7_HOPF_TRIAD,
  mockThetaShadowMod7,
  TurnEvaluationResult,
} from '../engine/mockTheta';
import { NinjaRigTelemetry } from '../engine/ninjaRig';
import { NinjaSpriteRig } from './NinjaSpriteRig';

export type StudioMode = 'party' | 'ascend' | 'gate2855' | 'd94';

interface WeylChord {
  fromRoot: number;
  toRoot: number;
  life: number;
}

const MODE_OPTIONS: readonly { id: StudioMode; label: string }[] = [
  { id: 'party', label: '8D Party Zone' },
  { id: 'ascend', label: '256D Climb' },
  { id: 'gate2855', label: 'Small-Talk Clap' },
  { id: 'd94', label: 'Moufang KV' },
];

export const StudioCanvasStage: React.FC = () => {
  const [mode, setMode] = useState<StudioMode>('party');
  const [isPlaying, setIsPlaying] = useState(true);
  const [showPartIds, setShowPartIds] = useState(false);
  const [turnInput, setTurnInput] = useState('The margin gate returns Unresolved on small-talk.');
  const [turnResult, setTurnResult] = useState<TurnEvaluationResult>(() =>
    evaluateTurnAction('The margin gate returns Unresolved on small-talk.', 3)
  );
  const [stepCounter, setStepCounter] = useState(0);

  const e8Roots = useMemo(() => generate240E8Roots(), []);
  const rootIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    e8Roots.forEach((r, idx) => map.set(r.join(','), idx));
    return map;
  }, [e8Roots]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<StudioMode>(mode);
  const playingRef = useRef<boolean>(isPlaying);
  const turnResultRef = useRef<TurnEvaluationResult>(turnResult);
  const tickRef = useRef<number>(0);
  const activeRootRef = useRef<number>(0);
  const chordsRef = useRef<WeylChord[]>([]);

  const [telemetry, setTelemetry] = useState<NinjaRigTelemetry>(() => ({
    activeDimOrder: 3,
    fanoLineQr7: 0,
    e8RootId: 0,
    icosian600cId: 0,
    hurwitz24cId: 0,
    mockF3Weight: MOCK_F3_24CELL[0],
    mockF5Weight: MOCK_F5_600CELL[0],
    mockF7Wedge: MOCK_F7_HOPF_TRIAD[0][0],
    mockShadowMod7: 1,
    associatorTorsion: 256,
  }));

  useEffect(() => {
    modeRef.current = mode;
    setTelemetry(computeFrameTelemetry(tickRef.current, mode));
  }, [mode]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    turnResultRef.current = turnResult;
  }, [turnResult]);

  const computeFrameTelemetry = (tick: number, currentMode: StudioMode): NinjaRigTelemetry => {
    const stepN = Math.floor(tick / 14) % 20;
    const w3 = MOCK_F3_24CELL[stepN];
    const w5 = MOCK_F5_600CELL[stepN];
    const turnRef = turnResultRef.current;

    const forceClap =
      currentMode === 'gate2855' || (turnRef.action === 'UNRESOLVED' && currentMode === 'party');
    const w7 = forceClap ? 0 : MOCK_F7_HOPF_TRIAD[0][stepN] || 1;
    const dimOrder =
      currentMode === 'ascend'
        ? 3 + (Math.floor(tick / 18) % 6) // Climbs 8D -> 16D -> 32D -> 64D -> 128D -> 256D
        : forceClap
          ? 4
          : 3;

    const shadow = mockThetaShadowMod7(stepN + Math.abs(w3));
    const fanoLine = (stepN + Math.abs(w3)) % 7;

    // Advance E8 root via exact bit-shift Weyl reflection on each step transition
    if (tick % 14 === 0 && w7 !== 0) {
      const prevIdx = activeRootRef.current;
      const alphaIdx = (stepN * 37 + Math.abs(w3) * 13 + w7 * 7) % 240;
      const nextVec = e8WeylReflect(e8Roots[prevIdx], e8Roots[alphaIdx]);
      const nextIdx = rootIndexMap.get(nextVec.join(',')) ?? ((prevIdx + 17) % 240);
      if (nextIdx !== prevIdx) {
        chordsRef.current.push({ fromRoot: prevIdx, toRoot: nextIdx, life: 1.0 });
        if (chordsRef.current.length > 14) {
          chordsRef.current.shift();
        }
      }
      activeRootRef.current = nextIdx;
    }

    return {
      activeDimOrder: dimOrder,
      fanoLineQr7: fanoLine,
      e8RootId: activeRootRef.current,
      icosian600cId: (activeRootRef.current * 13 + stepN) % 120,
      hurwitz24cId: activeRootRef.current % 24,
      mockF3Weight: w3,
      mockF5Weight: w5,
      mockF7Wedge: w7,
      mockShadowMod7: shadow,
      associatorTorsion: 180 + Math.abs(w3) * 32 + dimOrder * 48,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let rafId = 0;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const drawLightning = (x1: number, y1: number, x2: number, y2: number, color: string, seed: number) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.0;
      ctx.shadowColor = '#FFEE00';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const segments = 7;
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const jitter = Math.sin(seed * 1.7 + i * 3.1) * 10;
        const jitterY = Math.cos(seed * 1.3 + i * 2.7) * 10;
        ctx.lineTo(x1 + (x2 - x1) * t + jitter, y1 + (y2 - y1) * t + jitterY);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = () => {
      resizeCanvas();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      if (W === 0 || H === 0) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      if (playingRef.current && !reduceMotion) {
        tickRef.current += 1;
      }
      const tick = tickRef.current;
      const currentMode = modeRef.current;
      const tel = computeFrameTelemetry(tick, currentMode);

      if (tick % 8 === 0 && playingRef.current) {
        setTelemetry(tel);
        setStepCounter(Math.floor(tick / 14));
      }

      // Fade Weyl chords
      chordsRef.current.forEach((c) => {
        c.life = Math.max(0, c.life - 0.015);
      });
      chordsRef.current = chordsRef.current.filter((c) => c.life > 0.05);

      // Clear background
      ctx.fillStyle = '#050401';
      ctx.fillRect(0, 0, W, H);

      // Subtle coordinate hairline dividers (2 rows x 3 columns top/bottom layout)
      const splitY = H * 0.56;
      const topMidX = W * 0.46;
      const botCol1 = W * 0.34;
      const botCol2 = W * 0.67;

      ctx.strokeStyle = '#292100';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, splitY);
      ctx.lineTo(W, splitY);
      ctx.moveTo(topMidX, 0);
      ctx.lineTo(topMidX, splitY);
      ctx.moveTo(botCol1, splitY);
      ctx.lineTo(botCol1, H);
      ctx.moveTo(botCol2, splitY);
      ctx.lineTo(botCol2, H);
      ctx.stroke();

      const stepN = Math.floor(tick / 14) % 20;
      const fanoLine = FANO_QR7_LINES[tel.fanoLineQr7];

      const isCompact = W < 680;

      // ================================================================
      // PANEL A (Top-Left): 8D FANO "PARTY ZONE" REACTOR
      // ================================================================
      ctx.fillStyle = '#CCA300';
      ctx.font = `600 ${isCompact ? 9.5 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillText(
        isCompact ? '01. 8D FANO CORE' : '01. 8D FANO PARTY ZONE REACTOR (PG(2,2) · QR MOD 7)',
        14,
        22
      );

      const fanoCx = topMidX * 0.5;
      const fanoCy = splitY * 0.54;
      const fanoR = Math.min(topMidX * 0.35, splitY * 0.34);

      const fanoPts = [
        { x: fanoCx, y: fanoCy - fanoR },                         // e1
        { x: fanoCx - fanoR * 0.866, y: fanoCy + fanoR * 0.5 },   // e2
        { x: fanoCx + fanoR * 0.866, y: fanoCy + fanoR * 0.5 },   // e3
        { x: fanoCx - fanoR * 0.433, y: fanoCy - fanoR * 0.25 },  // e4
        { x: fanoCx + fanoR * 0.433, y: fanoCy - fanoR * 0.25 },  // e5
        { x: fanoCx, y: fanoCy + fanoR * 0.5 },                   // e6
        { x: fanoCx, y: fanoCy },                                 // e7 center
      ];

      // Inscribed Fano circle
      ctx.strokeStyle = tel.mockF7Wedge !== 0 ? '#5C4800' : '#261E00';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(fanoCx, fanoCy, fanoR * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // 7 Fano lines
      FANO_QR7_LINES.forEach((line, idx) => {
        const isActive = idx === tel.fanoLineQr7 && tel.mockF7Wedge !== 0;
        ctx.save();
        ctx.strokeStyle = isActive ? '#FFEE00' : '#3D3100';
        ctx.lineWidth = isActive ? 3 : 1.1;
        if (isActive) {
          ctx.shadowColor = '#FFD700';
          ctx.shadowBlur = 12;
        }
        ctx.beginPath();
        ctx.moveTo(fanoPts[line[0] - 1].x, fanoPts[line[0] - 1].y);
        ctx.lineTo(fanoPts[line[1] - 1].x, fanoPts[line[1] - 1].y);
        ctx.lineTo(fanoPts[line[2] - 1].x, fanoPts[line[2] - 1].y);
        ctx.stroke();
        ctx.restore();
      });

      // Fano nodes e1..e7
      fanoPts.forEach((pt, i) => {
        const inLine = fanoLine.includes(i + 1) && tel.mockF7Wedge !== 0;
        ctx.fillStyle = inLine ? '#FFEE00' : '#CCA300';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, inLine ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F5F0D8';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(`e${i + 1}`, pt.x + 7, pt.y + 3);
      });

      ctx.fillStyle = '#A88E38';
      ctx.font = `500 ${isCompact ? 8.5 : 10}px "JetBrains Mono", monospace`;
      ctx.fillText(
        isCompact
          ? `{e${fanoLine[0]},e${fanoLine[1]},e${fanoLine[2]}}`
          : `LINE {e${fanoLine[0]},e${fanoLine[1]},e${fanoLine[2]}} · SHADOW=${tel.mockShadowMod7 >= 0 ? '+' : ''}${tel.mockShadowMod7}`,
        14,
        splitY - 12
      );

      // ================================================================
      // PANEL B (Top-Right): 240-ROOT E8 COXETER WHEEL + 600-CELL / 24-CELL
      // ================================================================
      ctx.fillStyle = '#CCA300';
      ctx.font = `600 ${isCompact ? 9.5 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillText(
        isCompact ? '02. E8 COXETER WHEEL' : '02. E8 COXETER WHEEL (240 ROOTS) · 600-CELL (120) · 24-CELL (24)',
        topMidX + 14,
        22
      );

      const e8Cx = topMidX + (W - topMidX) * 0.5;
      const e8Cy = splitY * 0.54;
      const e8OuterR = Math.min((W - topMidX) * 0.36, splitY * 0.38);

      const getRootPos = (rootId: number) => {
        const ring = Math.floor(rootId / 30);
        const k = rootId % 30;
        const r = e8OuterR * (0.28 + (ring / 7) * 0.72);
        const angle = (k / 30) * Math.PI * 2 + ring * 0.104;
        return {
          x: e8Cx + Math.cos(angle) * r,
          y: e8Cy + Math.sin(angle) * r,
        };
      };

      // Inner 24-cell ring
      ctx.strokeStyle = '#332800';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(e8Cx, e8Cy, e8OuterR * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Weyl reflection laser chords
      chordsRef.current.forEach((chord) => {
        const p1 = getRootPos(chord.fromRoot);
        const p2 = getRootPos(chord.toRoot);
        ctx.strokeStyle = `rgba(255, 215, 0, ${(chord.life * 0.65).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      });

      // Draw all 240 E8 vertices
      const activePos = getRootPos(tel.e8RootId);
      for (let id = 0; id < 240; id++) {
        const pos = getRootPos(id);
        const isActive = id === tel.e8RootId;
        ctx.fillStyle = isActive ? '#FFEE00' : id % 30 === 0 ? '#997A00' : '#4A3B00';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isActive ? 5.2 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Highlight ring on active E8 root
      ctx.strokeStyle = '#FFEE00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(activePos.x, activePos.y, 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#A88E38';
      ctx.font = `500 ${isCompact ? 8.5 : 10}px "JetBrains Mono", monospace`;
      ctx.fillText(
        isCompact
          ? `E8 #${tel.e8RootId} · >> 2`
          : `E8 ROOT #${tel.e8RootId} · 600C #${tel.icosian600cId} · 24C #${tel.hurwitz24cId} · SHIFT >> 2`,
        topMidX + 14,
        splitY - 12
      );

      // Cross-canvas Bezier lightning from Ninja Part 48 (left edge) -> Fano Core -> Active E8 Root
      if (tel.mockF7Wedge !== 0) {
        drawLightning(2, fanoCy, fanoPts[6].x, fanoPts[6].y, '#FFEE00', tick * 0.2);
        drawLightning(fanoPts[6].x, fanoPts[6].y, activePos.x, activePos.y, '#FFD700', tick * 0.25 + 4);
      }

      // ================================================================
      // PANEL C (Bottom-Left): ZWEGERS MOCK THETA WEDGE RADAR
      // ================================================================
      ctx.fillStyle = '#CCA300';
      ctx.font = `600 ${isCompact ? 9 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillText(isCompact ? '03. MOCK CONE' : '03. MOCK THETA VERIFIED CONE', 14, splitY + 20);

      const coneCx = botCol1 * 0.5;
      const coneCy = splitY + (H - splitY) * 0.54;
      const coneR = Math.min(botCol1 * 0.36, (H - splitY) * 0.33);

      // Safe interior double-cone wedge
      ctx.fillStyle = tel.mockF7Wedge === 0 ? 'rgba(61, 49, 0, 0.25)' : 'rgba(255, 215, 0, 0.14)';
      ctx.beginPath();
      ctx.moveTo(coneCx, coneCy);
      ctx.lineTo(coneCx - coneR * 0.78, coneCy - coneR);
      ctx.lineTo(coneCx + coneR * 0.78, coneCy - coneR);
      ctx.closePath();
      ctx.moveTo(coneCx, coneCy);
      ctx.lineTo(coneCx - coneR * 0.78, coneCy + coneR);
      ctx.lineTo(coneCx + coneR * 0.78, coneCy + coneR);
      ctx.closePath();
      ctx.fill();

      // Box-Kite Null Rays (45-deg diagonals)
      ctx.strokeStyle = tel.mockF7Wedge === 0 ? '#FFEE00' : '#665200';
      ctx.lineWidth = tel.mockF7Wedge === 0 ? 2 : 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(coneCx - coneR, coneCy - coneR);
      ctx.lineTo(coneCx + coneR, coneCy + coneR);
      ctx.moveTo(coneCx + coneR, coneCy - coneR);
      ctx.lineTo(coneCx - coneR, coneCy + coneR);
      ctx.stroke();
      ctx.setLineDash([]);

      // Live candidate marker inside safe cone or on null ray
      const candX = tel.mockF7Wedge === 0 ? coneCx + coneR * 0.55 : coneCx + Math.sin(tick * 0.08) * coneR * 0.24;
      const candY = tel.mockF7Wedge === 0 ? coneCy - coneR * 0.55 : coneCy - coneR * 0.58;
      ctx.fillStyle = tel.mockF7Wedge === 0 ? '#FFAA00' : '#FFEE00';
      ctx.beginPath();
      ctx.arc(candX, candY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#A88E38';
      ctx.font = `500 ${isCompact ? 8 : 10}px "JetBrains Mono", monospace`;
      ctx.fillText(
        isCompact
          ? (tel.mockF7Wedge === 0 ? 'W=0 NULL' : `W=+${tel.mockF7Wedge}`)
          : (tel.mockF7Wedge === 0
            ? 'W_MOCK = 0 · BOX-KITE NULL BYPASSED'
            : `W_MOCK = +${tel.mockF7Wedge} · SAFE INTERIOR`),
        14,
        H - 12
      );

      // ================================================================
      // PANEL D (Bottom-Center): 9-RUNG CAYLEY-DICKSON WATERFALL (1D..256D)
      // ================================================================
      ctx.fillStyle = '#CCA300';
      ctx.font = `600 ${isCompact ? 9 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillText(isCompact ? '04. CD LADDER' : '04. CAYLEY-DICKSON LADDER (1D-256D)', botCol1 + 14, splitY + 20);

      const dims = ['1D', '2D', '4D', '8D', '16D', '32D', '64D', '128D', '256D'];
      const ladderW = botCol2 - botCol1 - 28;
      const barStep = ladderW / 9;
      const barBaseY = H - 30;
      const maxBarH = H - splitY - 68;

      dims.forEach((label, idx) => {
        const bx = botCol1 + 14 + idx * barStep;
        const active = idx <= tel.activeDimOrder;
        const frac = (idx + 1) / 9;
        const barH = active ? Math.max(14, maxBarH * frac) : 8;
        ctx.fillStyle = idx === 3 ? '#FFEE00' : active ? '#FFD700' : '#261E00';
        ctx.fillRect(bx, barBaseY - barH, Math.max(6, barStep - (isCompact ? 3 : 6)), barH);
        if (!isCompact || idx % 2 === 0 || idx === 8) {
          ctx.fillStyle = active ? '#FFD700' : '#7A6520';
          ctx.font = `600 ${isCompact ? 7.5 : 9}px "JetBrains Mono", monospace`;
          ctx.fillText(label, bx + 1, barBaseY + 14);
        }
      });

      // Hopf barrier divider between 8D (idx 3) and 16D (idx 4)
      const hopfX = botCol1 + 14 + 4 * barStep - 3;
      ctx.strokeStyle = '#FFEE00';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hopfX, splitY + 32);
      ctx.lineTo(hopfX, barBaseY);
      ctx.stroke();
      ctx.setLineDash([]);

      // ================================================================
      // PANEL E (Bottom-Right): RAMANUJAN 3RD / 5TH / 7TH q-OSCILLOSCOPE
      // ================================================================
      ctx.fillStyle = '#CCA300';
      ctx.font = `600 ${isCompact ? 9 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillText(isCompact ? '05. q-SERIES' : '05. RAMANUJAN q-SERIES OSCILLOSCOPE', botCol2 + 14, splitY + 20);

      const oscX = botCol2 + 14;
      const oscW = W - botCol2 - 28;
      const oscTop = splitY + 38;
      const oscH = H - splitY - 68;

      const drawWave = (
        arr: readonly number[],
        yCenter: number,
        scale: number,
        color: string,
        label: string
      ) => {
        ctx.fillStyle = color;
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.fillText(label, oscX, yCenter - 15);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 20; i++) {
          const px = oscX + (i / 19) * oscW;
          const idx = (i + stepN) % 20;
          const py = yCenter + 4 - arr[idx] * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      drawWave(MOCK_F7_HOPF_TRIAD[0], oscTop + oscH * 0.22, 2.2, '#FFEE00', `F0(q) 7th [Hopf]: ${MOCK_F7_HOPF_TRIAD[0][stepN]}`);
      drawWave(MOCK_F5_600CELL, oscTop + oscH * 0.56, 3.0, '#FFD700', `f0(q) 5th [600C]: ${MOCK_F5_600CELL[stepN]}φ`);
      drawWave(MOCK_F3_24CELL, oscTop + oscH * 0.90, 0.38, '#CCA300', `f(q)  3rd [24C]:  ${MOCK_F3_24CELL[stepN]}`);

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [e8Roots, rootIndexMap]);

  const handleStepOnce = () => {
    setIsPlaying(false);
    tickRef.current += 14;
    const tel = computeFrameTelemetry(tickRef.current, mode);
    setTelemetry(tel);
    setStepCounter(Math.floor(tickRef.current / 14));
  };

  const handleEvaluateTurn = (customText?: string) => {
    const text = customText ?? turnInput;
    if (customText !== undefined) setTurnInput(customText);
    const res = evaluateTurnAction(text, stepCounter + 3);
    setTurnResult(res);
    turnResultRef.current = res;
    if (res.action === 'UNRESOLVED') {
      setMode('gate2855');
    } else if (mode === 'gate2855') {
      setMode('party');
    }
    const nextTel = computeFrameTelemetry(tickRef.current, res.action === 'UNRESOLVED' ? 'gate2855' : mode);
    setTelemetry(nextTel);
  };

  // Live D94 Moufang demonstration sample for current active E8 root
  const moufangSample = useMemo(() => {
    const vec: Oct8 = [5, -3, 7, 2, -8, 4, -1, 6];
    const root = e8Roots[telemetry.e8RootId] ?? e8Roots[0];
    return moufangBindAndRecover(root, vec);
  }, [e8Roots, telemetry.e8RootId]);

  const dimLabel = `${1 << telemetry.activeDimOrder}D`;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 py-5">
      {/* Compact Workspace Control Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#3D3100] bg-[#090803] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Algebraic operating modes">
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  if (opt.id !== 'gate2855' && turnResult.action === 'UNRESOLVED') {
                    const resetTurn = evaluateTurnAction('The margin gate returns Unresolved on small-talk.', 3);
                    setTurnResult(resetTurn);
                    turnResultRef.current = resetTurn;
                  }
                }}
                className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[#FFD700] bg-[#FFD700] text-black font-bold'
                    : 'border-[#3D3100] bg-black text-[#CCA300] hover:border-[#FFD700] hover:text-[#FFD700]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="border border-[#3D3100] bg-black px-3 py-1.5 text-xs font-medium text-[#FFD700] whitespace-nowrap shrink-0 hover:border-[#FFD700]"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleStepOnce}
            className="border border-[#3D3100] bg-black px-3 py-1.5 text-xs font-medium text-[#FFD700] whitespace-nowrap shrink-0 hover:border-[#FFD700]"
          >
            Step
          </button>
          <button
            type="button"
            onClick={() => setShowPartIds((v) => !v)}
            className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              showPartIds
                ? 'border-[#FFD700] bg-[#1D1700] text-[#FFEE00]'
                : 'border-[#3D3100] bg-black text-[#CCA300] hover:border-[#FFD700]'
            }`}
          >
            {showPartIds ? 'Hide Part IDs' : 'Show Part IDs'}
          </button>
        </div>
      </div>

      {/* Main Split Stage: Left Ninja Caster (48-Part Rig) + Right Synchronized Visualizers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Left: 48-Part Ninja Rig Dock */}
        <section
          aria-label="Routon Shinobi Masked Rig"
          className="flex flex-col justify-between border border-[#3D3100] bg-[#070602] p-4 lg:col-span-4"
        >
          <div className="flex items-baseline justify-between gap-2 border-b border-[#292100] pb-2.5">
            <h1 className="font-display text-sm font-semibold tracking-wide text-[#FFD700]">
              Routon Shinobi (43-Part Masked Rig)
            </h1>
            <span className="font-mono-tabular text-xs text-[#CCA300]">
              {telemetry.mockF7Wedge === 0 ? '▲ UNRESOLVED' : '● VERIFIED'}
            </span>
          </div>

          <div className="relative my-1 flex h-[392px] items-center justify-center">
            <NinjaSpriteRig telemetry={telemetry} showPartIds={showPartIds} />
          </div>

          {/* Unboxed Telemetry Readouts */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#292100] pt-3 font-mono-tabular text-xs">
            <div className="flex justify-between">
              <span className="text-[#A88E38]">Dimension</span>
              <span className="font-semibold text-[#FFEE00]">{dimLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A88E38]">E8 Root</span>
              <span className="font-semibold text-[#FFD700]">#{telemetry.e8RootId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A88E38]">Fano QR(7)</span>
              <span className="font-semibold text-[#FFD700]">Line {telemetry.fanoLineQr7}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A88E38]">600-Cell</span>
              <span className="font-semibold text-[#FFD700]">#{telemetry.icosian600cId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A88E38]">Moufang KV</span>
              <span className="font-semibold text-[#FFEE00]">[{moufangSample.recovered.slice(0, 4).join(',')}]</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A88E38]">Face Mask</span>
              <span className="font-semibold text-[#FFD700]">LOCKED #14</span>
            </div>
          </div>
        </section>

        {/* Right: 5-Viewport Black & Yellow Canvas */}
        <section
          aria-label="Cayley-Dickson and E8 Visualizers"
          className="flex flex-col border border-[#3D3100] bg-[#050401] lg:col-span-8"
        >
          <canvas
            ref={canvasRef}
            data-testid="nemesis-visualizer-canvas"
            className="h-[510px] w-full cursor-crosshair"
          />
        </section>
      </div>

      {/* Interactive M3 (#2855) Turn Discriminator Evaluator */}
      <section
        aria-label="Issue 2855 Turn Discriminator Tester"
        className="border border-[#3D3100] bg-[#090803] p-4"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="turn-discriminator-input" className="text-xs font-semibold text-[#FFD700]">
              Issue #2855 Turn Discriminator (Mock Theta Wedge Gate · Zero Softmax / Zero Matmul)
            </label>
            <div
              data-testid="turn-gate-verdict"
              className="flex flex-wrap items-center gap-3 font-mono-tabular text-xs"
            >
              <div>
                <span className="text-[#A88E38]">Verdict: </span>
                <span className={turnResult.action === 'ASSERT' ? 'font-bold text-[#FFEE00]' : 'font-bold text-[#CCA300]'}>
                  {turnResult.action === 'ASSERT' ? '● ASSERT (WRITE)' : '▲ UNRESOLVED (CLAP)'}
                </span>
              </div>
              <span className="text-[#3D3100]">·</span>
              <div>
                <span className="text-[#A88E38]">Gate: </span>
                <span className="text-[#F5F0D8]">{turnResult.mapCheck.reason}</span>
              </div>
              <span className="text-[#3D3100]">·</span>
              <div>
                <span className="text-[#A88E38]">Zero-Divisor Products: </span>
                <span className="font-bold text-[#FFD700]">{turnResult.zeroDivisorProductsExecuted}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="turn-discriminator-input"
              type="text"
              value={turnInput}
              onChange={(e) => setTurnInput(e.target.value)}
              className="flex-1 border border-[#3D3100] bg-black px-3 py-2 font-mono-tabular text-xs text-[#F5F0D8] focus:border-[#FFD700] focus:outline-none"
              placeholder="Enter a factual assertion or small-talk turn..."
            />
            <button
              type="button"
              onClick={() => handleEvaluateTurn()}
              className="border border-[#FFD700] bg-[#FFD700] px-4 py-2 text-xs font-bold text-black whitespace-nowrap shrink-0 hover:bg-[#FFEE00]"
            >
              Evaluate Turn
            </button>
            <button
              type="button"
              onClick={() => handleEvaluateTurn('Casey owns the rust harness on branch main.')}
              className="border border-[#3D3100] bg-black px-3 py-2 text-xs text-[#CCA300] whitespace-nowrap shrink-0 hover:border-[#FFD700] hover:text-[#FFD700]"
            >
              Load Factual Turn
            </button>
            <button
              type="button"
              onClick={() => handleEvaluateTurn('Hey, how is the weather today?')}
              className="border border-[#3D3100] bg-black px-3 py-2 text-xs text-[#CCA300] whitespace-nowrap shrink-0 hover:border-[#FFD700] hover:text-[#FFD700]"
            >
              Load Small-Talk
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
