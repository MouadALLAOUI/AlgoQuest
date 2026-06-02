'use client';

import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface OnboardingStep {
  targetSelector: string;
  title: string;
  description: string;
  emoji: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

interface OnboardingTourProps {
  steps: OnboardingStep[];
  show: boolean;
  onComplete: () => void;
}

export function OnboardingTour({ steps, show, onComplete }: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [boxRect, setBoxRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const stepRef = useRef<OnboardingStep | null>(null);

  const step = steps[currentStep];
  stepRef.current = step ?? null;

  useEffect(() => {
    if (!show || !step) return;
    const measure = () => {
      const el = document.querySelector(step.targetSelector) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        setBoxRect({ x: rect.left, y: rect.top, w: rect.width, h: rect.height });
      } else {
        setBoxRect(null);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const interval = setInterval(measure, 200);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      clearInterval(interval);
    };
  }, [show, step]);

  if (!show || !step) return null;

  const handleNext = () => {
    if (currentStep >= steps.length - 1) {
      onComplete();
    } else {
      setCurrentStep(c => c + 1);
    }
  };

  const handleSkip = () => onComplete();

  const padding = 12;
  const spotlightX = boxRect ? boxRect.x - padding : 0;
  const spotlightY = boxRect ? boxRect.y - padding : 0;
  const spotlightW = boxRect ? boxRect.w + padding * 2 : 0;
  const spotlightH = boxRect ? boxRect.h + padding * 2 : 0;

  const tooltipW = 320;
  const tooltipMargin = 16;
  let tooltipLeft = spotlightX + spotlightW / 2 - tooltipW / 2;
  let tooltipTop = spotlightY + spotlightH + 24;
  let arrowOnTop = true;

  if (boxRect) {
    if (tooltipTop + 180 > window.innerHeight) {
      tooltipTop = Math.max(8, spotlightY - 180);
      arrowOnTop = false;
    }
    tooltipLeft = Math.max(8, Math.min(window.innerWidth - tooltipW - 8, tooltipLeft));
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="onboarding-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[200] pointer-events-auto"
        >
          <svg className="absolute inset-0 w-full h-full">
            <defs>
              <mask id="onboarding-mask">
                <rect width="100%" height="100%" fill="white" />
                {boxRect && (
                  <rect
                    x={spotlightX}
                    y={spotlightY}
                    width={spotlightW}
                    height={spotlightH}
                    rx="14"
                    fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="rgba(0,0,0,0.78)"
              mask="url(#onboarding-mask)"
            />
          </svg>

          {boxRect && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 250, damping: 22 }}
              className="absolute pointer-events-none"
              style={{
                left: spotlightX,
                top: spotlightY,
                width: spotlightW,
                height: spotlightH,
                borderRadius: 14,
                boxShadow: '0 0 0 3px #00f5ff, 0 0 32px rgba(0,245,255,0.7)',
              }}
            />
          )}

          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="absolute z-10"
            style={{ left: tooltipLeft, top: tooltipTop, width: tooltipW }}
          >
            <div className="relative bg-black/95 border-2 border-cyan-400 rounded-2xl p-5 shadow-[0_0_40px_rgba(0,245,255,0.5)] backdrop-blur-sm">
              {arrowOnTop ? (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-black/95 border-l-2 border-t-2 border-cyan-400 rotate-45" />
              ) : (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-black/95 border-r-2 border-b-2 border-cyan-400 rotate-45" />
              )}
              <div className="flex items-start gap-3 mb-3">
                <div className="text-3xl shrink-0">{step.emoji}</div>
                <div>
                  <div className="text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest mb-1">
                    Étape {currentStep + 1}/{steps.length}
                  </div>
                  <h4 className="text-base font-display font-bold text-cyan-200 leading-tight">
                    {step.title}
                  </h4>
                </div>
              </div>
              <p className="text-sm text-cyan-100/80 leading-relaxed font-mono mb-4">
                {step.description}
              </p>
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={handleSkip}
                  className="text-xs text-cyan-300/40 hover:text-cyan-200/70 transition-colors font-mono"
                >
                  Passer le tutoriel
                </button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleNext}
                  className="px-4 py-1.5 rounded-lg font-display font-bold text-xs uppercase tracking-wider bg-gradient-to-b from-cyan-300 to-cyan-500 text-black shadow-[0_0_16px_rgba(0,245,255,0.5)]"
                >
                  {currentStep >= steps.length - 1 ? '✓ Terminer' : 'Suivant →'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
