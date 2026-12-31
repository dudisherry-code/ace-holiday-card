/*
  Reusable controls. Every screen builds from these, so states (hover, press,
  focus, selected, disabled) are defined once. See DESIGN-SYSTEM.md, section 2.
*/
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import './primitives.css';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost';

export function Button({ variant = 'secondary', size = 'md', icon, children, className = '', ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md'; icon?: ReactNode }) {
  return (
    <button type="button" className={`btn btn-${variant} btn-${size} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, children, className = '', ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={`icon-btn ${className}`} {...rest}>
      {children}
    </button>
  );
}

/** Ace's rounded suggestion pill. `suggest` is the dashed variant for text Ace proposes. */
export function Pill({ suggest, selected, icon, children, className = '', ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { suggest?: boolean; selected?: boolean; icon?: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} className={`pill${suggest ? ' pill-suggest' : ''}${selected ? ' is-selected' : ''} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}

/** Ace's mark: the stroke and spark from ace-logo.svg. */
export function AceMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 92 91" aria-hidden="true" className="ace-mark">
      <path fill="currentColor" d="M56.2433 17.7342C56.7163 18.6141 56.7203 19.6716 56.254 20.5551L46.0206 39.9424L44.4262 42.943L21.9508 85.4035C21.4309 86.3857 20.4106 87 19.2993 87H5.01573C2.74731 87 1.29956 84.5795 2.3726 82.5809L44.0685 4.91992C45.1999 2.81266 48.2216 2.81188 49.3541 4.91855L56.2433 17.7342Z" />
      <path fill="currentColor" d="M88.9823 68.9462C90.7206 69.5741 90.75 72.0218 89.0274 72.6914L83.6794 74.77C81.0428 75.7959 78.9705 77.9195 78.0062 80.5766L76.0536 85.9821C75.4257 87.7203 72.9779 87.7498 72.3084 86.0271L70.2298 80.6792C69.2039 78.0426 67.0803 75.9703 64.4232 75.0059L59.0177 73.0533C57.2794 72.4254 57.25 69.9777 58.9726 69.3081L64.3206 67.2296C66.9572 66.2037 69.0295 64.08 69.9938 61.4229L71.9464 56.0174C72.5743 54.2792 75.0221 54.2497 75.6916 55.9724L77.7702 61.3203C78.7961 63.9569 80.9197 66.0292 83.5768 66.9936L88.9823 68.9462Z" />
    </svg>
  );
}
