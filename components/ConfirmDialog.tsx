"use client";

import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  busy = false,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // Our "open" prop decides whether the dialog is showing
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      // Esc key: let our own state close it, not the browser
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      // Click on the dark area outside the box
      onClick={(e) => {
        if (e.target === ref.current && !busy) onCancel();
      }}
      className="m-auto w-[min(92vw,26rem)] rounded-xl border-2 border-ink bg-surface p-0 text-ink shadow-[6px_6px_0_var(--shadow)] backdrop:bg-black/50"
    >
      <div className="p-6">
        <h2 id="confirm-title" className="font-heading text-xl font-bold">
          {title}
        </h2>
        <p id="confirm-message" className="mt-2 text-muted">
          {message}
        </p>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {/* Cancel comes first, so it is the button focused by default. That is safer for deleting. */}
          <button type="button" className="nb-btn" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border-2 border-ink bg-err px-4 py-2 text-sm font-semibold text-[#111111] shadow-[3px_3px_0_var(--shadow)] transition-all duration-100 hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_var(--shadow)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-acc disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}