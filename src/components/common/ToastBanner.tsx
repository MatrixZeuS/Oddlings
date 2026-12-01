import React from 'react';
import { useGame } from '../../context/GameContext';
import { MaterialIcon } from './MaterialIcon';

export const ToastBanner: React.FC = () => {
  const { toastMessage } = useGame();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
    >
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant shadow-md text-[13px] font-label font-bold text-on-surface">
        <MaterialIcon name="auto_awesome" filled className="text-[16px] text-primary" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
};
