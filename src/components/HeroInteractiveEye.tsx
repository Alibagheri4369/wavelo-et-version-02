import React, { useEffect, useRef } from 'react';

interface HeroInteractiveEyeProps {
  label?: string;
}

/**
 * Flat 2D Optical Eye & Gaze Reticle seamlessly merged into the dark Hero backdrop.
 * Zero 3D shadow/bubble protrusion and zero below-eye coordinates—drives pure GPU SVG
 * transforms via rAF to track pointer direction smoothly with gentle natural idle scans.
 */
export const HeroInteractiveEye: React.FC<HeroInteractiveEyeProps> = ({
  label = 'Interactive Pupil Lock',
}) => {
  const irisGroupRef = useRef<SVGGElement | null>(null);
  const ringGroupRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pointer = { x: 0, y: 0, active: false, lastMoveMs: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointer.x = Math.max(-1, Math.min(1, nx));
      pointer.y = Math.max(-1, Math.min(1, ny));
      pointer.active = true;
      pointer.lastMoveMs = performance.now();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let frameId = 0;
    let curX = 0;
    let curY = 0;
    let lastMs = performance.now();
    let elapsed = 0;

    const tick = (nowMs: number) => {
      const dt = Math.min((nowMs - lastMs) * 0.001, 0.08);
      lastMs = nowMs;
      elapsed += dt;

      const cursorFresh = pointer.active && nowMs - pointer.lastMoveMs < 2600;
      const targetX = prefersReduced
        ? 0
        : cursorFresh
          ? pointer.x
          : Math.sin(elapsed * 0.65) * 0.42 + Math.cos(elapsed * 1.45) * 0.1;
      const targetY = prefersReduced
        ? 0
        : cursorFresh
          ? pointer.y
          : Math.cos(elapsed * 0.85) * 0.24;

      const k = 1 - Math.exp(-8.5 * Math.max(dt, 0.016));
      curX += (targetX - curX) * k;
      curY += (targetY - curY) * k;

      const irisTx = curX * 22;
      const irisTy = curY * 14;
      const ringTx = curX * 8;
      const ringTy = curY * 5;

      if (irisGroupRef.current) {
        irisGroupRef.current.setAttribute(
          'transform',
          `translate(${irisTx.toFixed(2)} ${irisTy.toFixed(2)})`
        );
      }
      if (ringGroupRef.current) {
        ringGroupRef.current.setAttribute(
          'transform',
          `translate(${ringTx.toFixed(2)} ${ringTy.toFixed(2)})`
        );
      }

      if (!prefersReduced) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  // Precomputed radial iris fibers for crisp flat architectural illustration
  const fibers = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const r0 = 26 + (i % 3) * 3;
    const r1 = 62 - (i % 4) * 4;
    return {
      x1: 160 + Math.cos(a) * r0,
      y1: 160 + Math.sin(a) * r0,
      x2: 160 + Math.cos(a + 0.02) * r1,
      y2: 160 + Math.sin(a + 0.02) * r1,
      opacity: i % 2 === 0 ? 0.42 : 0.2,
    };
  });

  // 12 recessed 850nm IR emitter ticks around outer flat reticle
  const irTicks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return {
      cx: 160 + Math.cos(a) * 114,
      cy: 160 + Math.sin(a) * 114,
    };
  });

  return (
    <div
      role="img"
      aria-label={label}
      className="relative w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] lg:w-[340px] lg:h-[340px] flex items-center justify-center select-none pointer-events-none"
    >
      <svg
        viewBox="0 0 320 320"
        className="w-full h-full mix-blend-screen opacity-90"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="wavelo-flat-iris" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#081624" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#c58b38" stopOpacity="0.65" />
            <stop offset="52%" stopColor="#2b71a8" stopOpacity="0.88" />
            <stop offset="86%" stopColor="#16466d" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#071320" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="wavelo-flat-sclera" cx="50%" cy="50%" r="50%">
            <stop offset="50%" stopColor="#5bb0f0" stopOpacity="0.16" />
            <stop offset="82%" stopColor="#1d5b8c" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#071320" stopOpacity="0" />
          </radialGradient>

          <clipPath id="wavelo-flat-eyelid-clip">
            <path d="M 38 160 Q 160 66 282 160 Q 160 254 38 160 Z" />
          </clipPath>
        </defs>

        {/* Soft seamless background integration aura (no solid card/shadow) */}
        <circle cx="160" cy="160" r="144" fill="url(#wavelo-flat-sclera)" />

        {/* Subtle flat calibration rings */}
        <g ref={ringGroupRef} opacity="0.55">
          <circle
            cx="160"
            cy="160"
            r="134"
            fill="none"
            stroke="#5bb0f0"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            strokeDasharray="4 6"
          />
          <circle
            cx="160"
            cy="160"
            r="114"
            fill="none"
            stroke="#c8dae8"
            strokeOpacity="0.24"
            strokeWidth="0.8"
          />
          {irTicks.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.cx}
              cy={pt.cy}
              r="2.1"
              fill="#7dd3fc"
              fillOpacity="0.55"
            />
          ))}
        </g>

        {/* Crisp 2D Almond Eye Contour (Flat, Merged with Hero Background) */}
        <path
          d="M 38 160 Q 160 66 282 160 Q 160 254 38 160 Z"
          fill="#0b1f33"
          fillOpacity="0.32"
          stroke="#93c5fd"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />

        {/* Moving 2D Iris & Pupil Assembly Clipped Smoothly Inside Eyelids */}
        <g clipPath="url(#wavelo-flat-eyelid-clip)">
          <g ref={irisGroupRef}>
            {/* Flat anatomical iris circle */}
            <circle cx="160" cy="160" r="66" fill="url(#wavelo-flat-iris)" />
            <circle
              cx="160"
              cy="160"
              r="65"
              fill="none"
              stroke="#6ec4ff"
              strokeOpacity="0.52"
              strokeWidth="1.1"
            />

            {/* Radial iris fibers */}
            {fibers.map((f, idx) => (
              <line
                key={idx}
                x1={f.x1}
                y1={f.y1}
                x2={f.x2}
                y2={f.y2}
                stroke="#93c5fd"
                strokeOpacity={f.opacity}
                strokeWidth="0.85"
              />
            ))}

            {/* Flat dark pupil + clean 2D optical crosshair + corneal glint */}
            <circle cx="160" cy="160" r="24" fill="#040b14" fillOpacity="0.96" />
            <circle
              cx="160"
              cy="160"
              r="24"
              fill="none"
              stroke="#7dd3fc"
              strokeOpacity="0.6"
              strokeWidth="0.9"
            />
            <circle cx="169" cy="151" r="4.2" fill="#ffffff" fillOpacity="0.82" />
            <circle cx="151" cy="168" r="1.8" fill="#7dd3fc" fillOpacity="0.65" />

            {/* Thin flat gaze crosshair centered on pupil */}
            <line
              x1="126"
              y1="160"
              x2="146"
              y2="160"
              stroke="#7dd3fc"
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
            <line
              x1="174"
              y1="160"
              x2="194"
              y2="160"
              stroke="#7dd3fc"
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
            <line
              x1="160"
              y1="126"
              x2="160"
              y2="146"
              stroke="#7dd3fc"
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
            <line
              x1="160"
              y1="174"
              x2="160"
              y2="194"
              stroke="#7dd3fc"
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
          </g>
        </g>

        {/* Fine edge tick crosshairs */}
        <path
          d="M 160 12 V 28 M 160 292 V 308 M 12 160 H 28 M 292 160 H 308"
          stroke="#7dd3fc"
          strokeOpacity="0.38"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
};
