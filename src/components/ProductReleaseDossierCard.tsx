import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileCode2, ShieldCheck } from 'lucide-react';
import { PrecisionButton } from './PrecisionButton';

interface ProductReleaseDossierCardProps {
  notifyTitle: string;
  notifyBody: string;
  notifyPlaceholder: string;
  notifySubmit: string;
  notifyError: string;
  notifySuccess: string;
  language?: 'en' | 'nl';
}

/**
 * Uiverse + 21st.dev-inspired Kinetic Engineering Dossier & Early Access Card.
 * Replaces static light-gray signup box with a cursor-lit dark sapphire engineering panel
 * featuring included SDK/CAD deliverables and instant validation feedback.
 */
export const ProductReleaseDossierCard: React.FC<
  ProductReleaseDossierCardProps
> = ({
  notifyTitle,
  notifyBody,
  notifyPlaceholder,
  notifySubmit,
  notifyError,
  notifySuccess,
  language = 'en',
}) => {
  const isNl = language === 'nl';
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [glow, setGlow] = useState({ x: 50, y: 50, active: false });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!isValid) {
      setError(notifyError);
      return;
    }
    setError('');
    setSubmitted(true);
    setEmail('');
  };

  return (
    <div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setGlow({
          x: e.clientX - r.left,
          y: e.clientY - r.top,
          active: true,
        });
      }}
      onPointerLeave={() => setGlow((g) => ({ ...g, active: false }))}
      className="relative overflow-hidden rounded-2xl border border-wave-900/35 bg-[#081523] text-white p-6 sm:p-10 lg:p-12 shadow-md"
    >
      {/* Dynamic cursor illumination mesh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glow.active ? 1 : 0.35,
          background: `radial-gradient(460px circle at ${glow.x}px ${glow.y}px, rgba(56, 189, 248, 0.16), rgba(29, 91, 140, 0.08) 45%, transparent 75%)`,
        }}
      />

      {/* Fine optical dot matrix texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(147, 197, 253, 0.5) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300">
            <FileCode2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {isNl ? 'Technisch Dossier & SDK' : 'Engineering Dossier & SDK'}
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white headline-balance">
            {notifyTitle}
          </h2>

          <p className="text-sm sm:text-base leading-relaxed text-white/78 max-w-lg">
            {notifyBody}
          </p>

          <div className="pt-2 flex flex-wrap gap-3 text-xs text-wave-100">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              <span>STEP / CAD Envelope</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 border border-white/15">
              <span>C++ / Python Gaze Stream API</span>
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-xl border border-white/15 bg-[#0c1f33]/90 p-5 sm:p-6">
            {submitted ? (
              <div
                role="status"
                className="flex items-start gap-3 rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-4 py-4 text-sm text-emerald-100"
              >
                <CheckCircle2
                  className="w-5 h-5 text-emerald-300 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{notifySuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <label
                  htmlFor="product-notify-email"
                  className="block text-xs font-medium text-wave-200"
                >
                  {isNl ? 'Zakelijk of lab e-mailadres' : 'Work or laboratory email'}
                </label>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    id="product-notify-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={notifyPlaceholder}
                    className="flex-1 min-w-0 min-h-[44px] px-4 py-3 rounded-lg bg-[#06101c] border border-white/20 text-base sm:text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400"
                  />
                  <PrecisionButton
                    type="submit"
                    variant="primary"
                    className="w-full sm:w-auto justify-center min-h-[44px]"
                  >
                    <span>{notifySubmit}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </PrecisionButton>
                </div>

                {error && (
                  <p role="alert" className="text-xs text-rose-300">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
