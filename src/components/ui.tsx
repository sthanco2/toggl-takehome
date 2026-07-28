import { useEffect, type ReactNode } from 'react';
import { CloseIcon, InfoIcon } from '../app/Icons';
import './ui.css';

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  onClick,
  type = 'button',
  disabled,
  className = '',
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function Modal({
  title,
  onClose,
  children,
  width = 480,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <div
        className="modal"
        style={{ width }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/**
 * A one-tap chip. Onboarding lives or dies on attributes costing nothing to set —
 * if it feels like data entry in week one, people skip it and the whole thesis dies.
 */
export function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className={`chip${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** Read-only attribute pill, used wherever a client's attributes are displayed. */
export function AttributePill({ value, muted }: { value: string; muted?: boolean }) {
  return <span className={`pill${muted ? ' is-muted' : ''}`}>{value}</span>;
}

export function Tooltip({ text }: { text: string }) {
  return (
    <span className="tip" tabIndex={0} role="note" aria-label={text}>
      <InfoIcon size={13} />
      <span className="tip-body">{text}</span>
    </span>
  );
}

/**
 * Says out loud when a number is built on too little data. Hard requirement, not
 * decoration — the W0 story is only honest if early figures are labelled as early.
 */
export function ProvisionalTag({ entryCount }: { entryCount: number }) {
  return (
    <span className="provisional" title={`Based on ${entryCount} logged ${entryCount === 1 ? 'entry' : 'entries'}`}>
      Early read
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <h3 className="empty-title">{title}</h3>
      <p className="empty-body">{body}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

/**
 * Billed vs unbilled as a single bar. The unbilled portion is the whole point, so it
 * carries the only saturated colour on the page.
 */
export function SplitBar({
  billable,
  unbilled,
  height = 6,
}: {
  billable: number;
  unbilled: number;
  height?: number;
}) {
  const total = billable + unbilled;
  const pct = total > 0 ? (billable / total) * 100 : 100;
  return (
    <span className="splitbar" style={{ height }} aria-hidden>
      <span className="splitbar-billed" style={{ width: `${pct}%` }} />
    </span>
  );
}
