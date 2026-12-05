import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string; // the tooltip, and what screen readers announce
  tone?: "neutral" | "danger";
};

export default function IconButton({
  label,
  tone = "neutral",
  className = "",
  children,
  ...rest
}: Props) {
  const colors = tone === "danger" ? "bg-err text-[#111111]" : "bg-surface text-ink";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-ink ${colors} shadow-[3px_3px_0_var(--shadow)] transition-all duration-100 hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_var(--shadow)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-acc disabled:pointer-events-none disabled:opacity-50 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}