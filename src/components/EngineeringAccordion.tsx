import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SubsystemChapter } from '../i18n/translations';
import { CameraPresetId, SceneModeId } from './EyeTrackerScene';
import { PrecisionButton } from './PrecisionButton';
import { ResilientImage } from './ResilientImage';

interface EngineeringAccordionProps {
  chapters: SubsystemChapter[];
  onInspect: (preset: CameraPresetId, mode?: SceneModeId) => void;
}

/**
 * 21st.dev / ReactBits-inspired Expanding Architectural Image Accordion.
 * Desktop renders interactive side-by-side panels that smoothly expand on click/hover;
 * mobile renders clean collapsible accordion rows.
 */
export const EngineeringAccordion: React.FC<EngineeringAccordionProps> = ({
  chapters,
  onInspect,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="space-y-4">
      {/* Desktop Expanding Horizontal Image Accordion */}
      <div className="hidden lg:flex items-stretch gap-3 h-[470px]">
        {chapters.map((chapter, idx) => {
          const isOpen = idx === activeIndex;
          return (
            <div
              key={chapter.index}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => setActiveIndex(idx)}
              onMouseEnter={() => setActiveIndex(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveIndex(idx);
                }
              }}
              className={`relative overflow-hidden rounded-xl border transition-[flex-grow,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wave-700 ${
                isOpen
                  ? 'flex-[3.4] border-wave-700/70 shadow-[0_24px_48px_-20px_rgba(8,23,38,0.35)]'
                  : 'flex-[1] border-dawn-300 hover:border-wave-600/60'
              }`}
            >
              <ResilientImage
                src={chapter.imageSrc}
                alt={chapter.imageAlt}
                aspectClassName="h-full w-full"
                fallbackTitle={chapter.title}
                className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
                  isOpen ? 'scale-100' : 'scale-110 brightness-[0.82]'
                }`}
              />

              {/* Directional dark gradient veil for WCAG AA readability */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                  isOpen
                    ? 'bg-gradient-to-t from-[#071320]/95 via-[#071320]/58 via-50% to-[#071320]/20'
                    : 'bg-gradient-to-t from-[#071320]/90 via-[#071320]/45 to-[#071320]/25'
                }`}
              />

              {/* Panel Top Index */}
              <div className="absolute top-5 left-5 right-5 flex items-center justify-between gap-2 text-xs font-medium text-wave-200">
                <span className="tabular-nums">{chapter.index}</span>
                {isOpen && (
                  <span className="truncate text-white/80">
                    {chapter.eyebrow}
                  </span>
                )}
              </div>

              {/* Collapsed Vertical Label vs Expanded Architectural Readout */}
              {!isOpen ? (
                <div className="absolute inset-x-5 bottom-6">
                  <h3 className="font-display text-base font-semibold text-white leading-snug line-clamp-2">
                    {chapter.title}
                  </h3>
                </div>
              ) : (
                <div className="absolute inset-x-6 bottom-6 space-y-3.5 max-w-xl">
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-white headline-balance">
                    {chapter.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-white/85">
                    {chapter.description}
                  </p>
                  <p className="pt-2.5 border-t border-white/15 text-xs leading-relaxed text-wave-100">
                    {chapter.motionDetail}
                  </p>
                  <div className="pt-1">
                    <PrecisionButton
                      variant="primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspect(chapter.preset, chapter.mode);
                      }}
                    >
                      <span>{chapter.inspectLabel}</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </PrecisionButton>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile & Tablet Clean Interactive Accordion */}
      <div className="lg:hidden space-y-3">
        {chapters.map((chapter, idx) => {
          const isOpen = idx === activeIndex;
          return (
            <div
              key={chapter.index}
              className={`rounded-xl border overflow-hidden transition-colors duration-200 ${
                isOpen
                  ? 'border-wave-700 bg-white shadow-xs'
                  : 'border-dawn-300 bg-dawn-50'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setActiveIndex(idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="text-xs font-semibold text-wave-700 tabular-nums shrink-0">
                    {chapter.index}
                  </span>
                  <span className="font-display text-base font-semibold text-dawn-900 truncate">
                    {chapter.title}
                  </span>
                </div>
                <span className="text-xs font-medium text-wave-700 shrink-0">
                  {isOpen ? '−' : '+'}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 space-y-4">
                  <div className="overflow-hidden rounded-lg border border-dawn-200">
                    <ResilientImage
                      src={chapter.imageSrc}
                      alt={chapter.imageAlt}
                      aspectClassName="aspect-[16/9]"
                      fallbackTitle={chapter.title}
                      className="w-full aspect-[16/9] object-cover block"
                    />
                  </div>
                  <p className="text-sm leading-relaxed text-dawn-700">
                    {chapter.description}
                  </p>
                  <p className="text-xs leading-relaxed text-dawn-600 pt-2 border-t border-dawn-200">
                    {chapter.motionDetail}
                  </p>
                  <PrecisionButton
                    variant="surface"
                    onClick={() => onInspect(chapter.preset, chapter.mode)}
                  >
                    <span>{chapter.inspectLabel}</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </PrecisionButton>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
