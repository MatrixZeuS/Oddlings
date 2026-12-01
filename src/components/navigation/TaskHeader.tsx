import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../common/MaterialIcon';

interface TaskHeaderProps {
  title: string;
  icon: string;
  iconBadgeClass?: string;
  backTo?: string;
  backLabel?: string;
  maxWidthClass?: string;
  rightSlot?: React.ReactNode;
}

export const TaskHeader: React.FC<TaskHeaderProps> = ({
  title,
  icon,
  iconBadgeClass = 'bg-lavender text-on-lavender',
  backTo = '/game',
  backLabel = 'Back',
  maxWidthClass = 'max-w-7xl',
  rightSlot,
}) => {
  const navigate = useNavigate();

  return (
    <header className="w-full px-4 sm:px-6 pt-4 pb-2 z-20">
      <div
        className={`${maxWidthClass} mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-4 rounded-2xl lg:rounded-full bg-surface-container-lowest border border-outline-variant px-4 sm:px-6 py-2 shadow-sm`}
      >
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate(backTo)}
            aria-label={backLabel}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface px-3.5 sm:px-4 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 cursor-pointer"
          >
            <MaterialIcon name="arrow_back" className="text-[16px]" />
            <span className="font-label font-bold text-[14px]">{backLabel}</span>
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${iconBadgeClass}`}
            >
              <MaterialIcon name={icon} filled className="text-[16px]" />
            </span>
            <h1 className="font-headline font-extrabold text-[17px] sm:text-[18px] text-on-surface leading-tight">
              {title}
            </h1>
          </div>
        </div>

        {rightSlot && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightSlot}</div>}
      </div>
    </header>
  );
};
