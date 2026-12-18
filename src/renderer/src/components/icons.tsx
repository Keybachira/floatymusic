import type { ReactNode } from "react";

export function SpotifyLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#1ED760" />
      <g fill="none" stroke="#0b0b0b" strokeLinecap="round">
        <path d="M5.6 8.7Q12 6.6 18.5 10.1" strokeWidth="2" />
        <path d="M6.4 12.2Q12 10.6 17.6 13.4" strokeWidth="1.7" />
        <path d="M7.2 15.5Q12 14.2 16.8 16.4" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

export function Equalizer({ active }: { active: boolean }) {
  return (
    <span
      className={`eq inline-flex items-end h-3 ${active ? "" : "paused"}`}
      aria-hidden
    >
      <span style={{ height: 12 }} />
      <span style={{ height: 12 }} />
      <span style={{ height: 12 }} />
    </span>
  );
}

interface IconBtnProps {
  children: ReactNode;
  onClick?: () => void;
  title: string;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}

export function IconBtn({
  children,
  onClick,
  title,
  active,
  disabled,
  className = "",
}: IconBtnProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`icon-btn no-drag ${active ? "on" : ""} ${className}`}
    >
      {children}
    </button>
  );
}
