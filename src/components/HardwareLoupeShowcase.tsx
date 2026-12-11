import React, { useState } from 'react';
import {
  Camera,
  Crosshair,
  Eye,
  Monitor,
  ScanEye,
  Search,
} from 'lucide-react';
import { ResilientImage } from './ResilientImage';

type ShowcaseAngleId =
  | 'prototype_side'
  | 'prototype_front'
  | 'pupil_macro'
  | 'pccr_math';

interface TelemetryPin {
  id: string;
  xPct: number;
  yPct: number;
  code: string;
  tagValue: string;
  title: string;
  spec: string;
  detail: string;
}

interface AngleStageDef {
  id: ShowcaseAngleId;
  tabLabel: string;
  imageSrc: string;
  imageClassName: string;
  pins: TelemetryPin[];
}

interface HardwareLoupeShowcaseProps {
  imageSrc?: string;
  imageAlt: string;
  language?: 'en' | 'nl';
}

const PHOTO_SIDE = '/assets/aistudio/image_bc0b9034.webp';
const PHOTO_FRONT = '/assets/aistudio/image_10b8988b.webp';
const PHOTO_EYE = '/assets/aistudio/image_5e7f0dc8.webp';
const PHOTO_PCCR = '/assets/aistudio/images__93__bae0b21d.webp';

const STAGES_EN: AngleStageDef[] = [
  {
    id: 'prototype_side',
    tabLabel: '01 · Rail & Camera Rig',
    imageSrc: PHOTO_SIDE,
    imageClassName: 'w-full h-full object-cover object-center block',
    pins: [
      {
        id: 'lens',
        xPct: 59,
        yPct: 30,
        code: 'LENS',
        tagValue: '16mm · 850nm · 90Hz',
        title: 'NIR Machine-Vision Lens & Barrel',
        spec: 'f = 16 mm · f/2.0 · 850 nm Bandpass',
        detail:
          'Threaded matte-black telephoto optical barrel captures crisp dark-pupil contrast across wide workstation depths without ambient room glare.',
      },
      {
        id: 'carriage',
        xPct: 50,
        yPct: 57,
        code: 'RAIL',
        tagValue: '±540mm · 4× Rollers',
        title: 'WAVELO Orange Saddle & V-Roller Truck',
        spec: '1,080 mm Travel · Timing-Belt Driven',
        detail:
          'Custom orange carriage straddles the T-slot aluminum beam with dual bottom-mounted V-groove wheels and zero-backlash belt clamping.',
      },
      {
        id: 'chain',
        xPct: 24,
        yPct: 60,
        code: 'BELT',
        tagValue: '0.03mm · Zero-Play',
        title: 'Toothed Timing Belt & Drag Chain',
        spec: 'GT2 Steel-Core Belt + Flex Chain',
        detail:
          'Paired high-tension timing belt and rear articulated cable carrier route power and 90 Hz camera telemetry cleanly along the beam.',
      },
      {
        id: 'monitor',
        xPct: 72,
        yPct: 86,
        code: 'SCREEN',
        tagValue: '3× Displays · 11.1ms',
        title: 'Monitor Horizon & Cursor Lock Plane',
        spec: '3× 27" Span · 11.1 ms Pipeline',
        detail:
          'Mounted directly above multi-monitor bezels, converting lens angle and rail coordinate directly into real-time desktop cursor gaze coordinates.',
      },
    ],
  },
  {
    id: 'prototype_front',
    tabLabel: '02 · Gimbal & Lens Core',
    imageSrc: PHOTO_FRONT,
    imageClassName: 'w-full h-full object-cover object-[50%_28%] scale-[1.06] block',
    pins: [
      {
        id: 'front_lens',
        xPct: 43,
        yPct: 28,
        code: 'OPTIC',
        tagValue: 'f/2.0 · NIR Filter',
        title: 'Precision Coaxial Infrared Objective',
        spec: '850 nm Filter · Global Shutter CMOS',
        detail:
          'Recessed multi-coated lens front isolates 850 nm corneal reflections while suppressing visible-spectrum monitor flicker.',
      },
      {
        id: 'gimbal',
        xPct: 53,
        yPct: 47,
        code: 'GIMBAL',
        tagValue: '±32° Yaw · −22° Tilt',
        title: 'Two-Axis Orange & Black Pivot Yoke',
        spec: '0.04° Angular Repeatability',
        detail:
          'Compact pan-and-tilt fork decouples rotational pointing from horizontal gantry travel for perpetual perpendicular pupil alignment.',
      },
      {
        id: 'saddle_front',
        xPct: 51,
        yPct: 64,
        code: 'WAVELO',
        tagValue: '2-DOF Chassis · Dual Wheel',
        title: 'Embossed WAVELO Linear Saddle',
        spec: 'Preloaded Bottom Rollers',
        detail:
          'Rigid orange carriage links the overhead rail mechanics with the top-mounted optical box and rear drag chain.',
      },
    ],
  },
  {
    id: 'pupil_macro',
    tabLabel: '03 · Corneal Pupil Lock',
    imageSrc: PHOTO_EYE,
    imageClassName: 'w-full h-full object-cover object-center block',
    pins: [
      {
        id: 'pupil_center',
        xPct: 50,
        yPct: 56,
        code: 'PUPIL',
        tagValue: 'Ø 3.84mm · Locked',
        title: 'Sub-Millimeter Dark Pupil Centroid',
        spec: 'Ø 3.84 mm · 90 Hz Centroid Lock',
        detail:
          'Real-time ellipse fitting locks onto the exact dark pupil boundary center even under natural blink recovery and iris dilation.',
      },
      {
        id: 'purkinje',
        xPct: 53,
        yPct: 44,
        code: 'GLINT',
        tagValue: '12-Pt · 850nm Ring',
        title: 'Corneal Purkinje Reflection Geometry',
        spec: '0.42° Mean Gaze Accuracy',
        detail:
          'Crisp ring glints mirrored on the curved tear film decouple subtle head micro-movements from true rotational gaze shifts.',
      },
      {
        id: 'pccr_overlay',
        xPct: 66,
        yPct: 35,
        code: 'P-CR',
        tagValue: 'P → CR Vector Lock',
        title: 'Pupil-Center Corneal-Reflection Vector',
        spec: 'Red P Axis · Green CR Axis',
        detail:
          'Measuring the delta between the Red Pupil center crosshair and Green Purkinje glint crosshair yields sub-degree screen gaze coordinates.',
      },
    ],
  },
  {
    id: 'pccr_math',
    tabLabel: '04 · PCCR Vector Calibration',
    imageSrc: PHOTO_PCCR,
    imageClassName: 'w-full h-full object-cover object-center block',
    pins: [
      {
        id: 'red_crosshair',
        xPct: 47,
        yPct: 53,
        code: 'P-AXIS',
        tagValue: 'Pupil Center (Red)',
        title: 'Fitted Dark-Pupil Elliptical Center',
        spec: 'Sub-pixel Ellipse Fit',
        detail:
          'Red vertical and horizontal reference lines bisect the exact geometric centroid of the pupil across dynamic brightness levels.',
      },
      {
        id: 'green_glint',
        xPct: 58,
        yPct: 42,
        code: 'CR-GLINT',
        tagValue: 'Purkinje Reflection (Green)',
        title: '1st-Surface Corneal Reflection Reference',
        spec: '850 nm Point Anchor',
        detail:
          'Green crosshairs track the invariant mirror glint reflected from the anterior cornea surface during natural head sway.',
      },
      {
        id: 'blue_vector',
        xPct: 52,
        yPct: 48,
        code: 'VECTOR',
        tagValue: 'ΔX +4.2° · ΔY −1.8°',
        title: 'Invariant Blue Gaze Vector Arrow',
        spec: '0.42° Mean Gaze Accuracy',
        detail:
          'Subtracting Pupil Center from Corneal Reflection extracts pure eyeball rotation independent of millimeter-scale head translation.',
      },
    ],
  },
];

const STAGES_NL: AngleStageDef[] = [
  {
    id: 'prototype_side',
    tabLabel: '01 · Rail & Camerawagen',
    imageSrc: PHOTO_SIDE,
    imageClassName: 'w-full h-full object-cover object-center block',
    pins: [
      {
        id: 'lens',
        xPct: 59,
        yPct: 30,
        code: 'LENS',
        tagValue: '16mm · 850nm · 90Hz',
        title: 'NIR Machine-Vision Lens & Behuizing',
        spec: 'f = 16 mm · f/2.0 · 850 nm Bandpass',
        detail:
          'Matzwarte telelens legt haarscherpe pupilcontrasten vast over een brede werkplek zonder hinderlijke schittering.',
      },
      {
        id: 'carriage',
        xPct: 50,
        yPct: 57,
        code: 'RAIL',
        tagValue: '±540mm · 4× Rollen',
        title: 'WAVELO Oranje Wagen & V-Groefrollen',
        spec: '1.080 mm Slag · Tandriemaandrijving',
        detail:
          'Oranje wagen geleidt geruisloos over de T-slot aluminium balk dankzij voorgespannen rollagers en tandriemaandrijving.',
      },
      {
        id: 'chain',
        xPct: 24,
        yPct: 60,
        code: 'RIEM',
        tagValue: '0,03mm · Spelingvrij',
        title: 'Tandriem & Flexibele Kabelrups',
        spec: 'GT2 Staalkern-riem + Kabelrups',
        detail:
          'Geleid voeding en 90 Hz sensordata storingsvrij mee langs de rail zonder hangende kabels voor het scherm.',
      },
      {
        id: 'monitor',
        xPct: 72,
        yPct: 86,
        code: 'SCHERM',
        tagValue: '3× Schermen · 11,1ms',
        title: 'Monitorrand & Cursor-referentievlak',
        spec: '3× 27" Bereik · 11,1 ms Vertraging',
        detail:
          'Direct boven de monitoren geplaatst om railpositie en lenshoek realtime om te zetten in cursorcoördinaten.',
      },
    ],
  },
  {
    id: 'prototype_front',
    tabLabel: '02 · Gimbal & Voorlens',
    imageSrc: PHOTO_FRONT,
    imageClassName: 'w-full h-full object-cover object-[50%_28%] scale-[1.06] block',
    pins: [
      {
        id: 'front_lens',
        xPct: 43,
        yPct: 28,
        code: 'OPTIEK',
        tagValue: 'f/2.0 · NIR-filter',
        title: 'Coaxiale Infrarood Objectieflens',
        spec: '850 nm Filter · Global-Shutter CMOS',
        detail:
          'Meervoudig gecoate lens isoleert 850 nm corneareflecties en onderdrukt zichtbaar schermlicht.',
      },
      {
        id: 'gimbal',
        xPct: 53,
        yPct: 47,
        code: 'GIMBAL',
        tagValue: '±32° Pan · −22° Tilt',
        title: 'Twee-assige Oranje & Zwarte Gimbal',
        spec: '0,04° Hoeknauwkeurigheid',
        detail:
          'Compacte pan/tilt-vork ontkoppelt kijkrichting van zijdelingse railverplaatsing voor zuivere pupiltracking.',
      },
      {
        id: 'saddle_front',
        xPct: 51,
        yPct: 64,
        code: 'WAVELO',
        tagValue: '2-DOF · Dubbele Rollen',
        title: 'WAVELO Lineaire Slede',
        spec: 'Voorgespannen Onderrollen',
        detail:
          'Stijve behuizing verbindt de lineaire aluminium rail met de bovenop gemonteerde camera-unit.',
      },
    ],
  },
  {
    id: 'pupil_macro',
    tabLabel: '03 · Cornea & Pupil',
    imageSrc: PHOTO_EYE,
    imageClassName: 'w-full h-full object-cover object-center block',
    pins: [
      {
        id: 'pupil_center',
        xPct: 50,
        yPct: 56,
        code: 'PUPIL',
        tagValue: 'Ø 3,84mm · Lock',
        title: 'Sub-millimeter Pupilcentrum',
        spec: 'Ø 3,84 mm · 90 Hz Centroid Lock',
        detail:
          'Snelle ellipsdetectie bepaalt het exacte middelpunt van de pupil tijdens oogbeweging en lichtaanpassing.',
      },
      {
        id: 'purkinje',
        xPct: 53,
        yPct: 44,
        code: 'GLINT',
        tagValue: '12-Pt · 850nm Ring',
        title: 'Cornea Purkinje-reflectiering',
        spec: '0,42° Gemiddelde Bliknauwkeurigheid',
        detail:
          'Infrarode puntreflecties op het hoornvlies compenseren kleine hoofdbewegingen voor stabiele blikberekening.',
      },
      {
        id: 'pccr_overlay',
        xPct: 66,
        yPct: 35,
        code: 'P-CR',
        tagValue: 'P → CR Vector Lock',
        title: 'Pupil-Center Cornea-Reflectievector',
        spec: 'Rode P-as · Groene CR-as',
        detail:
          'Het vectorverschil tussen het rode pupilcentrum en de groene Purkinje-reflectie levert sub-graad schermcoördinaten.',
      },
    ],
  },
  {
    id: 'pccr_math',
    tabLabel: '04 · PCCR Vector Kalibratie',
    imageSrc: PHOTO_PCCR,
    imageClassName: 'w-full h-full object-cover object-center block',
    pins: [
      {
        id: 'red_crosshair',
        xPct: 47,
        yPct: 53,
        code: 'P-AS',
        tagValue: 'Pupilcentrum (Rood)',
        title: 'Nauwkeurige Ellips-Pupilbepaling',
        spec: 'Sub-pixel Centroid Fit',
        detail:
          'Rode kruislijnen kruisen exact op het geometrische middelpunt van de pupil ongeacht wisselend schermlicht.',
      },
      {
        id: 'green_glint',
        xPct: 58,
        yPct: 42,
        code: 'CR-GLINT',
        tagValue: 'Purkinje-glans (Groen)',
        title: 'Hoornvlies Referentiepunt',
        spec: '850 nm Ankerpunt',
        detail:
          'Groene lijnen volgen de stabiele infrarode lichtreflectie op het hoornvlies om lichte hoofdbewegingen te compenseren.',
      },
      {
        id: 'blue_vector',
        xPct: 52,
        yPct: 48,
        code: 'VECTOR',
        tagValue: 'ΔX +4,2° · ΔY −1,8°',
        title: 'Blauwe Blikrichtingsvector',
        spec: '0,42° Gemiddelde Nauwkeurigheid',
        detail:
          'Het verschil tussen pupilcentrum en corneareflectie isoleert zuivere oogrotatie voor directe cursorsturing.',
      },
    ],
  },
];

/**
 * Redesigned Hardware Prototype & Multi-Angle Optical Inspector.
 * Showcases all three authentic prototype/pupil photos with live numerical telemetry badges
 * anchored on the Camera Lens, Human Pupil, and an Interactive 3-Monitor Cursor Pad.
 */
export const HardwareLoupeShowcase: React.FC<HardwareLoupeShowcaseProps> = ({
  imageAlt,
  language = 'en',
}) => {
  const isNl = language === 'nl';
  const stages = isNl ? STAGES_NL : STAGES_EN;

  const [stageIdx, setStageIdx] = useState(0);
  const activeStage = stages[stageIdx] ?? stages[0];
  const [selectedPinId, setSelectedPinId] = useState(activeStage.pins[0].id);
  const [loupe, setLoupe] = useState({ x: 50, y: 40, active: false });

  // Interactive triple-monitor cursor telemetry pad state
  const [cursorNorm, setCursorNorm] = useState({ x: 0.62, y: 0.44 });

  const activePin =
    activeStage.pins.find((p) => p.id === selectedPinId) ?? activeStage.pins[0];

  const switchStage = (idx: number) => {
    setStageIdx(idx);
    setSelectedPinId(stages[idx].pins[0].id);
  };

  const handleLoupeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setLoupe({
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
      active: true,
    });
  };

  // Live computed desktop monitor cursor telemetry
  const desktopPxX = Math.round((cursorNorm.x - 0.5) * 5760); // triple-1920px span
  const desktopPxY = Math.round(cursorNorm.y * 1080);
  const railTargetMm = Math.round((cursorNorm.x - 0.5) * 1080);
  const screenZone =
    cursorNorm.x < 0.34
      ? isNl
        ? 'Links'
        : 'Display L'
      : cursorNorm.x > 0.66
        ? isNl
          ? 'Rechts'
          : 'Display R'
        : isNl
          ? 'Midden'
          : 'Display C';

  return (
    <div className="rounded-2xl border border-dawn-300 bg-white overflow-hidden shadow-xs">
      {/* Top Angle Switcher & Optical Loupe Bar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-dawn-200 bg-dawn-50 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-dawn-900">
          <ScanEye className="w-4 h-4 text-wave-700 shrink-0" aria-hidden="true" />
          <span>
            {isNl
              ? 'Hardware Prototype & Numerieke Telemetrie'
              : 'Hardware Prototype & Optical Telemetry'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full lg:w-auto">
          {stages.map((st, idx) => {
            const active = idx === stageIdx;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => switchStage(idx)}
                aria-pressed={active}
                className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium transition-colors truncate ${
                  active
                    ? 'bg-[#1D5B8C] border-[#1D5B8C] text-white'
                    : 'bg-white border-dawn-300 text-dawn-700 hover:border-wave-700'
                }`}
              >
                {st.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main High-Resolution Stage (DOM matches CSS selector 1: div:nth-of-type(2) > div:nth-of-type(1) > img:nth-of-type(1)) */}
      <div
        onPointerMove={handleLoupeMove}
        onPointerLeave={() => setLoupe((p) => ({ ...p, active: false }))}
        className="relative aspect-[4/3] sm:aspect-[16/9] min-h-[250px] sm:min-h-[340px] max-h-[540px] w-full overflow-hidden bg-[#0a1622] cursor-crosshair select-none"
      >
        <ResilientImage
          src={activeStage.imageSrc}
          alt={imageAlt}
          aspectClassName="h-full w-full"
          fallbackTitle="WaveloT.tech · Optical Rail Hardware"
          className={activeStage.imageClassName}
        />

        {/* Subtle bottom/top contrast scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101c]/75 via-transparent to-[#06101c]/20"
        />

        {/* Floating top-right loupe hint */}
        <div className="pointer-events-none hidden sm:inline-flex items-center gap-1.5 absolute top-3.5 right-4 px-3 py-1 rounded-lg bg-[#081523]/90 border border-white/15 text-[11px] font-medium text-white/85">
          <Search className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
          <span>
            {isNl ? '1.8× Optische Loep actief' : '1.8× Optical Loupe active'}
          </span>
        </div>

        {/* 1.8x Magnifying Optical Loupe Lens */}
        {loupe.active && (
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute w-40 h-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-300 shadow-[0_14px_40px_rgba(6,16,28,0.7)] overflow-hidden z-20"
            style={{
              left: `${loupe.x}%`,
              top: `${loupe.y}%`,
              backgroundImage: `url(${activeStage.imageSrc})`,
              backgroundSize: '185% 185%',
              backgroundPosition: `${loupe.x}% ${loupe.y}%`,
            }}
          >
            <div className="w-full h-full border border-white/25 rounded-full flex items-center justify-center">
              <div className="w-4 h-px bg-sky-300/80" />
              <div className="absolute w-px h-4 bg-sky-300/80" />
            </div>
          </div>
        )}

        {/* Numerical Hardware Telemetry Badges Anchored Directly on Lens / Rail / Pupil / Monitor */}
        {activeStage.pins.map((pin) => {
          const isSelected = pin.id === activePin.id;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedPinId(pin.id);
              }}
              aria-pressed={isSelected}
              style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center gap-1.5 px-2 py-1 sm:px-2.5 rounded-lg border text-[10px] sm:text-[11px] font-semibold tabular-nums transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isSelected
                  ? 'bg-[#1D5B8C] border-sky-200 text-white scale-105 shadow-[0_0_0_4px_rgba(56,189,248,0.3)]'
                  : 'bg-[#081523]/92 border-white/45 text-white/95 hover:border-sky-300 hover:scale-105'
              }`}
            >
              <span className="text-sky-300">{pin.code}</span>
              <span aria-hidden="true" className="hidden sm:inline text-white/35">
                ·
              </span>
              <span className="hidden sm:inline whitespace-nowrap">{pin.tagValue}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Pin Full Detail Banner */}
      <div className="p-4 sm:p-6 bg-dawn-50 border-t border-dawn-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-wave-700 tabular-nums">
              {activePin.code}
            </span>
            <span aria-hidden="true" className="text-dawn-400">
              ·
            </span>
            <span className="font-medium text-wave-800">{activePin.spec}</span>
          </div>
          <h3 className="font-display text-lg font-semibold text-dawn-900">
            {activePin.title}
          </h3>
          <p className="text-sm text-dawn-600 leading-relaxed">
            {activePin.detail}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeStage.pins.map((pin) => {
            const selected = pin.id === activePin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => setSelectedPinId(pin.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors tabular-nums ${
                  selected
                    ? 'bg-wave-700 border-wave-700 text-white'
                    : 'bg-white border-dawn-300 text-dawn-800 hover:border-wave-700'
                }`}
              >
                {pin.code}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Target Real-Time Hardware + Eye + Monitor Cursor Bento Strip */}
      <div className="p-5 sm:p-6 bg-white border-t border-dawn-200 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Camera Lens & Gimbal Photo (image_10b8988b.png) */}
        <button
          type="button"
          onClick={() => switchStage(1)}
          className={`group text-left rounded-xl border overflow-hidden transition-all ${
            stageIdx === 1
              ? 'border-wave-700 shadow-sm ring-1 ring-wave-700/30'
              : 'border-dawn-300 hover:border-wave-600'
          }`}
        >
          <div className="relative h-36 overflow-hidden bg-[#0a1622]">
            <img
              src={PHOTO_FRONT}
              alt="Front WAVELO camera pod and orange gimbal"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-[50%_28%] scale-[1.08] transition-transform duration-500 group-hover:scale-[1.12]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101c]/90 via-transparent to-transparent"
            />
            {/* Reticle + Live Number Directly Over Camera Lens */}
            <div className="absolute top-[27%] left-[44%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border border-sky-300/90 flex items-center justify-center pointer-events-none">
              <div className="w-2 h-2 rounded-full bg-sky-300/80" />
            </div>
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white tabular-nums">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lens 16mm · f/2.0</span>
              </span>
              <span>90 Hz · ±32°</span>
            </div>
          </div>
          <div className="p-3.5 bg-dawn-50">
            <p className="text-xs font-semibold text-dawn-900">
              {isNl ? 'Cameralens & Oranje Gimbal' : 'Camera Lens & Orange Gimbal'}
            </p>
            <p className="text-[11px] text-dawn-600 mt-0.5 tabular-nums">
              850 nm Bandpass · ±540 mm Travel
            </p>
          </div>
        </button>

        {/* Card 2: Corneal Pupil Macro Photo (image_5e7f0dc8.png) */}
        <button
          type="button"
          onClick={() => switchStage(2)}
          className={`group text-left rounded-xl border overflow-hidden transition-all ${
            stageIdx === 2
              ? 'border-wave-700 shadow-sm ring-1 ring-wave-700/30'
              : 'border-dawn-300 hover:border-wave-600'
          }`}
        >
          <div className="relative h-36 overflow-hidden bg-[#0a1622]">
            <img
              src={PHOTO_EYE}
              alt="Human pupil corneal reflection tracking close-up"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101c]/90 via-transparent to-transparent"
            />
            {/* Optical Reticle Ring Locked Directly Over Pupil */}
            <div className="absolute top-[55%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full border border-sky-300 flex items-center justify-center pointer-events-none">
              <Crosshair className="w-3.5 h-3.5 text-sky-200" aria-hidden="true" />
            </div>
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white tabular-nums">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pupil Ø 3.84 mm</span>
              </span>
              <span>0.42° Acc.</span>
            </div>
          </div>
          <div className="p-3.5 bg-dawn-50">
            <p className="text-xs font-semibold text-dawn-900">
              {isNl ? 'Pupil & Cornea-glints' : 'Pupil & Corneal Reflections'}
            </p>
            <p className="text-[11px] text-dawn-600 mt-0.5 tabular-nums">
              12-Pt Purkinje Ring · 680 mm Range
            </p>
          </div>
        </button>

        {/* Card 3: Interactive Triple-Monitor Cursor Coordinate Tracker */}
        <div
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setCursorNorm({
              x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
              y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
            });
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setCursorNorm({
              x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
              y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
            });
          }}
          className="rounded-xl border border-dawn-300 overflow-hidden bg-dawn-50 cursor-crosshair select-none touch-none"
        >
          <div className="relative h-36 bg-[#071320] p-3 flex flex-col justify-between overflow-hidden">
            {/* Triple monitor wireframe silhouette */}
            <div className="grid grid-cols-3 gap-1.5 h-full opacity-55 pointer-events-none">
              <div className="rounded border border-sky-400/35 bg-sky-950/30" />
              <div className="rounded border border-sky-400/55 bg-sky-950/40" />
              <div className="rounded border border-sky-400/35 bg-sky-950/30" />
            </div>

            {/* Live Moving Monitor Gaze Cursor + Telemetry Readout */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
              style={{
                left: `${cursorNorm.x * 100}%`,
                top: `${cursorNorm.y * 100}%`,
              }}
            >
              <div className="w-7 h-7 rounded-full border border-sky-300 bg-[#1d5b8c]/45 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-white" />
              </div>
              <span className="mt-1 block px-1.5 py-0.5 rounded bg-[#081523]/95 border border-sky-300/60 text-[9px] font-bold text-white whitespace-nowrap tabular-nums">
                {desktopPxX > 0 ? `+${desktopPxX}` : desktopPxX}px, {desktopPxY}px
              </span>
            </div>

            <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold text-white tabular-nums pointer-events-none">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{screenZone}</span>
              </span>
              <span>Rail {railTargetMm > 0 ? `+${railTargetMm}` : railTargetMm}mm</span>
            </div>
          </div>

          <div className="p-3.5 bg-dawn-50">
            <p className="text-xs font-semibold text-dawn-900">
              {isNl ? 'Monitor Cursor & Werkvlak' : 'Monitor Cursor & Gaze Target'}
            </p>
            <p className="text-[11px] text-dawn-600 mt-0.5 tabular-nums">
              {isNl ? 'Beweeg cursor over schermen · 11,1 ms' : 'Move cursor across screens · 11.1 ms'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
