import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import { MaterialIcon } from '../common/MaterialIcon';

const STEPS = [
  {
    title: 'Welcome to your little world.',
    body: 'Mossy Meadow is alive with gentle hills, a lily pond, and curious Oddlings waiting to meet you.',
    badge: 'Step 1 of 4',
    badgeClass: 'bg-mint text-on-mint',
  },
  {
    title: 'Create your very first Oddling.',
    body: 'Mix and match body shapes, expressive eyes, ears, horns, tails, patterns, and personalities in real-time 3D.',
    badge: 'Step 2 of 4',
    badgeClass: 'bg-peach text-on-peach',
  },
  {
    title: 'Give it a cozy home.',
    body: 'Decorate the meadow with glowing mushrooms, cottages, berry bowls, and wildflowers in the Habitat Builder.',
    badge: 'Step 3 of 4',
    badgeClass: 'bg-butter-yellow text-on-butter-yellow',
  },
  {
    title: 'Discover what makes it special.',
    body: 'Feed, play, and pet your Oddlings to help them grow and hatch unique offspring in Breeding & Evolution.',
    badge: 'Step 4 of 4',
    badgeClass: 'bg-lavender text-on-lavender',
  },
];

export const OnboardingModal: React.FC = () => {
  const { state, completeOnboarding } = useGame();
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  if (state.onboardingCompleted || isAutostart) return null;

  const current = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome guide"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-deep-charcoal/40"
    >
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <span className={`px-3 py-1 rounded-full text-[12px] font-label font-bold ${current.badgeClass}`}>
            {current.badge}
          </span>
          <button
            type="button"
            onClick={completeOnboarding}
            className="text-[12px] font-label font-bold text-on-surface-variant hover:text-on-surface px-2.5 py-1 rounded-full hover:bg-surface-container-low cursor-pointer"
          >
            Skip Guide
          </button>
        </div>

        <h2 className="font-headline font-extrabold text-[22px] text-on-surface mb-2">
          {current.title}
        </h2>
        <p className="font-body text-[14px] text-on-surface-variant leading-relaxed mb-6">
          {current.body}
        </p>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {STEPS.map((s, idx) => (
              <span
                key={s.badge}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex ? 'w-6 bg-primary' : 'w-2 bg-outline-variant'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {isLast ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    completeOnboarding();
                    navigate('/create');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-primary hover:opacity-95 text-on-primary font-label font-bold text-[13px] shadow-sm transition-opacity cursor-pointer"
                >
                  <MaterialIcon name="auto_awesome" className="text-[16px]" />
                  <span>Create Oddling</span>
                </button>
                <button
                  type="button"
                  onClick={completeOnboarding}
                  className="px-4 py-2.5 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface font-label font-bold text-[13px] cursor-pointer"
                >
                  Explore
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary hover:opacity-95 text-on-primary font-label font-bold text-[14px] shadow-sm transition-opacity cursor-pointer"
              >
                <span>Next</span>
                <MaterialIcon name="arrow_forward" className="text-[16px]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
