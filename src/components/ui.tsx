/*
  Small shared building blocks. Every screen uses these instead of writing
  the same Tailwind classes again, so the app stays consistent.
*/

import type { ReactNode } from "react";

/* ---------- Card: the white rounded box ---------- */

type CardProps = {
  children: ReactNode;
  padding?: "md" | "lg"; // md for list items, lg for page panels
  className?: string;
  as?: "div" | "section" | "article";
  highlighted?: boolean; // brand tint, e.g. the message an item came from
};

export function Card({ children, padding = "lg", className = "", as: Tag = "section", highlighted = false }: CardProps) {
  const pad = padding === "lg" ? "p-5" : "p-4";
  const tone = highlighted ? "border-brand bg-brand-soft" : "border-line bg-card";
  return <Tag className={`rounded-2xl border ${tone} ${pad} ${className}`}>{children}</Tag>;
}

/* ---------- Button ---------- */

// primary: main action. secondary: white with border. soft: brand tint.
// link: underlined text. text: plain brand-colour text (back buttons, "try a sample").
type ButtonVariant = "primary" | "secondary" | "soft" | "link" | "text";

/** The classes for each button style. Also used on <label> for the file upload button. */
export function buttonClasses(variant: ButtonVariant, className = "", size: "md" | "lg" = "md"): string {
  const height = size === "lg" ? "min-h-14 text-heading" : "min-h-11";
  const base = `inline-flex ${height} items-center justify-center gap-2 font-semibold`;
  const styles: Record<ButtonVariant, string> = {
    primary: "rounded-full bg-brand px-5 text-on-brand shadow-md",
    secondary: "rounded-full border border-brand/40 bg-card px-5 text-brand shadow-sm",
    soft: "rounded-full border border-brand bg-brand-soft px-5 text-brand",
    link: "px-1 text-brand underline underline-offset-4",
    text: "px-1 text-brand",
  };
  return `${base} ${styles[variant]} ${className}`;
}

type ButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  variant?: ButtonVariant;
  className?: string;
  type?: "button" | "submit";
  ariaLabel?: string;
  size?: "md" | "lg"; // lg for the one main action on a screen
  disabled?: boolean;
};

export function Button({ children, onClick, variant = "primary", className = "", type = "button", ariaLabel, size = "md", disabled = false }: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={buttonClasses(variant, `${className} disabled:cursor-not-allowed disabled:opacity-50`, size)}
    >
      {children}
    </button>
  );
}

/* ---------- Label: the small uppercase heading ---------- */

export function Label({ children, className = "text-muted" }: { children: ReactNode; className?: string }) {
  return <p className={`text-caption font-semibold tracking-wider uppercase ${className}`}>{children}</p>;
}

/** A Label with a line under it, used to start each group on the brief. */
export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className={className}>{children}</Label>
      <div className="h-1 rounded-full bg-line" />
    </div>
  );
}

/* ---------- Badge: small rounded pill ---------- */

export function Badge({ children, className = "bg-page text-muted" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-caption font-semibold tracking-wide whitespace-nowrap uppercase ${className}`}>
      {children}
    </span>
  );
}

/* ---------- Notice: a coloured message box ---------- */

const NOTICE_TONES = {
  error: "bg-urgent-soft",
  warning: "bg-soon-soft",
  info: "bg-brand-soft",
};

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: keyof typeof NOTICE_TONES }) {
  return (
    <p role={tone === "error" ? "alert" : undefined} className={`rounded-xl px-4 py-3 text-sm ${NOTICE_TONES[tone]}`}>
      {children}
    </p>
  );
}
