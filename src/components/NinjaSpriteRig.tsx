import React, { useMemo } from 'react';
import { FANO_QR7_LINES } from '../engine/cayleyDickson';
import { evaluateNinja48PartRig, NinjaRigTelemetry, RigTransform } from '../engine/ninjaRig';
import {
  ARM_JOINTS,
  computeJointPivotTransform,
  computeSpritePartTransform,
  RIG_VIEWBOX_H,
  RIG_VIEWBOX_W,
  SPRITE_RIG_LAYERS,
  SpritePartPlacement,
} from '../engine/spriteRigLayout';

interface NinjaSpriteRigProps {
  readonly telemetry: NinjaRigTelemetry;
  readonly showPartIds?: boolean;
}

const FANO_NODES_IN_TETRAHEDRON: readonly [number, number][] = [
  [180, 146], // e1 top apex
  [124, 240], // e2 bottom-left
  [236, 240], // e3 bottom-right
  [152, 194], // e4 mid-left
  [208, 194], // e5 mid-right
  [180, 240], // e6 bottom-mid
  [180, 208], // e7 center
];

const ARM_PART_IDS = new Set([37, 38, 39, 40]);

export const NinjaSpriteRig: React.FC<NinjaSpriteRigProps> = ({
  telemetry,
  showPartIds = false,
}) => {
  const transforms = useMemo(() => {
    const list = evaluateNinja48PartRig(telemetry);
    const map = new Map<number, RigTransform>();
    list.forEach((item) => map.set(item.partId, item));
    return map;
  }, [telemetry]);

  const specById = useMemo(() => {
    const map = new Map<number, SpritePartPlacement>();
    SPRITE_RIG_LAYERS.forEach((spec) => map.set(spec.id, spec));
    return map;
  }, []);

  const fanoLine = FANO_QR7_LINES[telemetry.fanoLineQr7 % 7];
  const isClapped = telemetry.mockF7Wedge === 0;
  const part48Tf = transforms.get(48);

  const renderStaticSpriteImage = (spec: SpritePartPlacement) => {
    const targetH = (spec.targetW / spec.naturalW) * spec.naturalH * spec.scaleYMult;
    return (
      <image
        href={spec.file}
        x={spec.cx - spec.targetW / 2}
        y={spec.cy - targetH / 2}
        width={spec.targetW}
        height={targetH}
        preserveAspectRatio="none"
      />
    );
  };

  const renderArmChain = (side: 'left' | 'right') => {
    const upperSpec = specById.get(side === 'left' ? 37 : 38);
    const forearmSpec = specById.get(side === 'left' ? 39 : 40);
    if (!upperSpec || !forearmSpec) return null;

    const shoulderJoint = side === 'left' ? ARM_JOINTS.leftShoulder : ARM_JOINTS.rightShoulder;
    const elbowJoint = side === 'left' ? ARM_JOINTS.leftElbow : ARM_JOINTS.rightElbow;

    const upperRig = transforms.get(upperSpec.id);
    const forearmRig = transforms.get(forearmSpec.id);

    // 1. Shoulder parent group moves the entire arm (upper sleeve + forearm + wrist + hand) cleanly together
    const shoulderParentTf = computeJointPivotTransform(
      shoulderJoint.x,
      shoulderJoint.y,
      upperRig?.dx ?? 0,
      upperRig?.dy ?? 0,
      upperRig?.rotDeg ?? 0
    );

    // 2. Forearm/hand group rotates at the connected elbow joint inside the shoulder coordinate frame
    const forearmBase = computeSpritePartTransform(forearmSpec, forearmRig);
    // 3. Upper sleeve keeps its calibrated static angle relative to the rotating shoulder group
    const upperBase = computeSpritePartTransform(upperSpec, undefined);

    return (
      <g key={`arm-${side}`} data-arm={side} transform={shoulderParentTf}>
        {/* Upper arm sleeve stays behind the forward-bent forearm so the sleeve cuff never occludes the wrist */}
        <g
          data-part={upperSpec.id}
          transform={upperBase.transform}
          opacity={upperBase.opacity}
          data-elbow-x={elbowJoint.x}
          data-elbow-y={elbowJoint.y}
        >
          {renderStaticSpriteImage(upperSpec)}
        </g>
        <g data-part={forearmSpec.id} transform={forearmBase.transform} opacity={forearmBase.opacity}>
          {renderStaticSpriteImage(forearmSpec)}
        </g>
      </g>
    );
  };

  return (
    <svg
      viewBox={`0 0 ${RIG_VIEWBOX_W} ${RIG_VIEWBOX_H}`}
      className="h-full w-full select-none"
      role="img"
      aria-label="Masked articulated Live2D Routon Shinobi sprite rig casting the 8D Fano Plane tetrahedron"
    >
      <defs>
        <radialGradient id="nemesis-sprite-aura" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#FFEE00" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#FFD700" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#070602" stopOpacity="0" />
        </radialGradient>
        <filter id="nemesis-tetra-glow" x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Subtle Dimensional Golden Backlight */}
      <ellipse
        cx="180"
        cy="235"
        rx={isClapped ? 52 : 128 + telemetry.activeDimOrder * 3.5}
        ry={isClapped ? 60 : 195 + telemetry.activeDimOrder * 4.5}
        fill="url(#nemesis-sprite-aura)"
      />

      {/* Articulated Sprite Layers (Arm chains mounted cleanly at shoulder/elbow joints in place of raw 37..40) */}
      {SPRITE_RIG_LAYERS.map((spec) => {
        if (spec.id === 39) return renderArmChain('left');
        if (spec.id === 40) return renderArmChain('right');
        if (ARM_PART_IDS.has(spec.id)) return null;

        const rig = transforms.get(spec.id);
        const adjustedRig: RigTransform | undefined =
          spec.id === 48 && rig
            ? {
                ...rig,
                rotDeg: telemetry.mockShadowMod7 * 3.5,
                scaleX: Math.max(0, Math.min(1.14, 0.94 + (telemetry.activeDimOrder - 3) * 0.04)),
                scaleY: Math.max(0, Math.min(1.14, 0.94 + (telemetry.activeDimOrder - 3) * 0.04)),
              }
            : rig;

        const { transform, opacity } = computeSpritePartTransform(spec, adjustedRig);
        if (opacity <= 0.01) return null;

        return (
          <g
            key={spec.id}
            data-part={spec.id}
            transform={transform}
            opacity={opacity}
          >
            {renderStaticSpriteImage(spec)}

            {/* Crisp Laser Wireframe + Active Fano QR(7) Pulse over Part 48 Halo */}
            {spec.id === 48 && !isClapped && (
              <g filter="url(#nemesis-tetra-glow)">
                <polygon
                  points="180,146 124,240 236,240"
                  fill="none"
                  stroke="#FFD700"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <line x1="180" y1="146" x2="171" y2="222" stroke="#FFD700" strokeWidth="2.4" />
                <line x1="180" y1="146" x2="191" y2="219" stroke="#FFD700" strokeWidth="2.4" />
                <line x1="124" y1="240" x2="191" y2="219" stroke="#FFD700" strokeWidth="2.4" />
                <line x1="236" y1="240" x2="171" y2="222" stroke="#FFD700" strokeWidth="2.4" />

                <polygon
                  points="180,146 124,240 236,240"
                  fill="none"
                  stroke="#FFFBE0"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <line x1="180" y1="146" x2="171" y2="222" stroke="#FFFBE0" strokeWidth="1.1" />
                <line x1="124" y1="240" x2="191" y2="219" stroke="#FFFBE0" strokeWidth="1.1" />
                <line x1="236" y1="240" x2="171" y2="222" stroke="#FFFBE0" strokeWidth="1.1" />

                <circle
                  cx="180"
                  cy="208"
                  r="27"
                  fill="none"
                  stroke="#FFD700"
                  strokeWidth="1.1"
                  strokeDasharray="3 2"
                  opacity="0.85"
                />

                <polyline
                  points={`${FANO_NODES_IN_TETRAHEDRON[fanoLine[0] - 1][0]},${FANO_NODES_IN_TETRAHEDRON[fanoLine[0] - 1][1]} ${FANO_NODES_IN_TETRAHEDRON[fanoLine[1] - 1][0]},${FANO_NODES_IN_TETRAHEDRON[fanoLine[1] - 1][1]} ${FANO_NODES_IN_TETRAHEDRON[fanoLine[2] - 1][0]},${FANO_NODES_IN_TETRAHEDRON[fanoLine[2] - 1][1]}`}
                  fill="none"
                  stroke="#FFEE00"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {[
                  [180, 146, 5.2],
                  [124, 240, 5.2],
                  [236, 240, 5.2],
                  [171, 222, 3.6],
                  [191, 219, 3.6],
                ].map(([vx, vy, r], idx) => (
                  <g key={idx}>
                    <circle cx={vx} cy={vy} r={r} fill="#FFEE00" opacity="0.9" />
                    <circle cx={vx} cy={vy} r={r * 0.55} fill="#FFFFFF" />
                  </g>
                ))}

                {part48Tf && FANO_NODES_IN_TETRAHEDRON.map(([nx, ny], idx) => (
                  <circle
                    key={idx}
                    cx={nx}
                    cy={ny}
                    r={fanoLine.includes(idx + 1) ? 3.2 : 1.8}
                    fill={fanoLine.includes(idx + 1) ? '#FFFFFF' : '#FFD700'}
                    opacity={fanoLine.includes(idx + 1) ? 0.95 : 0.65}
                  />
                ))}
              </g>
            )}
          </g>
        );
      })}

      {/* #2855 Clap Cancellation Burst & Verdict Tag */}
      {isClapped && (
        <g>
          <polygon
            points="180,164 189,184 210,188 191,197 183,218 173,197 152,188 172,183"
            fill="#FFEE00"
            stroke="#000000"
            strokeWidth="1.6"
            filter="url(#nemesis-tetra-glow)"
          />
          <rect x="78" y="476" width="204" height="21" fill="#000000" stroke="#FFEE00" strokeWidth="1.2" />
          <text
            x="180"
            y="490"
            textAnchor="middle"
            fill="#FFEE00"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            CLAP · W_MOCK = 0 · UNRESOLVED
          </text>
        </g>
      )}

      {/* Optional Part-ID Inspection Overlay in Outer Margins */}
      {showPartIds && (
        <g fontSize="8" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill="#FFEE00">
          <line x1="142" y1="57" x2="88" y2="57" stroke="#CCA300" strokeWidth="0.9" />
          <text x="12" y="60">01-07 HAIR</text>

          <line x1="215" y1="94" x2="262" y2="94" stroke="#CCA300" strokeWidth="0.9" />
          <text x="265" y="97">08-11 BAND</text>

          <line x1="158" y1="110" x2="88" y2="110" stroke="#CCA300" strokeWidth="0.9" />
          <text x="10" y="113">17-24 EYES</text>

          <line x1="205" y1="127" x2="262" y2="127" stroke="#CCA300" strokeWidth="0.9" />
          <text x="265" y="130">14 MASK ON</text>

          <line x1="126" y1="186" x2="64" y2="178" stroke="#CCA300" strokeWidth="0.9" />
          <text x="8" y="175">37/39 L-ARM</text>

          <line x1="234" y1="186" x2="294" y2="178" stroke="#CCA300" strokeWidth="0.9" />
          <text x="296" y="175">38/40 R-ARM</text>

          <line x1="78" y1="242" x2="54" y2="242" stroke="#CCA300" strokeWidth="0.9" />
          <text x="8" y="245">32 CAPE</text>

          <line x1="282" y1="242" x2="306" y2="242" stroke="#CCA300" strokeWidth="0.9" />
          <text x="310" y="245">33 CAPE</text>

          <line x1="180" y1="244" x2="180" y2="276" stroke="#FFEE00" strokeWidth="1.0" />
          <rect x="132" y="274" width="96" height="16" fill="#000000" stroke="#FFD700" strokeWidth="0.8" />
          <text x="180" y="285" textAnchor="middle">48 FANO JUTSU</text>

          <line x1="116" y1="342" x2="72" y2="342" stroke="#CCA300" strokeWidth="0.9" />
          <text x="8" y="345">41 OVER 42/43</text>
        </g>
      )}
    </svg>
  );
};
