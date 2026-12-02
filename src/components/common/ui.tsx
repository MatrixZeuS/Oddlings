import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { audio } from '../../services/audioService';

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled, icon, className = '', type = 'button', title }: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
  type?: 'button' | 'submit';
  title?: string;
}) {
  return (
    <button
      type={type}
      title={title}
      className={`btn btn-${variant} btn-${size} ${className}`}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        audio.ui();
        onClick?.();
      }}
    >
      {icon}
      {children && <span>{children}</span>}
    </button>
  );
}

export function Chip({ children, tone = 'mint', icon }: { children: ReactNode; tone?: 'mint' | 'lavender' | 'peach' | 'sky' | 'butter' | 'coral' | 'cloud'; icon?: ReactNode }) {
  return (
    <span className={`chip chip-${tone}`}>
      {icon}
      {children}
    </span>
  );
}

export function StatBar({ label, value, tone = 'mint', icon }: { label: string; value: number; tone?: 'mint' | 'lavender' | 'peach' | 'sky' | 'butter' | 'coral'; icon?: ReactNode }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="statbar" aria-label={`${label} ${v}%`}>
      <div className="statbar-head">
        <span className="statbar-label">
          {icon}
          {label}
        </span>
        <span className="statbar-value">{v}%</span>
      </div>
      <div className="statbar-track">
        <div className={`statbar-fill fill-${tone}`} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, icon, onClose, children, wide, actions }: { title: string; subtitle?: string; icon?: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; actions?: ReactNode }) {
  return (
    <div className="panel-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`panel ${wide ? 'panel-wide' : ''}`} role="dialog" aria-label={title}>
        <header className="panel-header">
          <div className="panel-title">
            {icon && <span className="panel-icon">{icon}</span>}
            <div>
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="panel-actions">
            {actions}
            <button className="icon-btn" aria-label="Close" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </header>
        <div className="panel-body">{children}</div>
      </section>
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <em>{o.count}</em>}
        </button>
      ))}
    </div>
  );
}
