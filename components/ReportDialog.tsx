"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const REASONS = [
  { value: "copyright", label: "It copies work that belongs to someone else" },
  { value: "personal_info", label: "It contains personal or private information" },
  { value: "inappropriate", label: "It is offensive or inappropriate" },
  { value: "spam", label: "It is spam or not study material" },
  { value: "other", label: "Something else" },
] as const;

type Props = {
  open: boolean;
  setId: string;
  onClose: () => void;
  onReported: () => void;
};

export default function ReportDialog({ open, setId, onClose, onReported }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Start with an empty form each time it opens
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setReason("");
      setDetails("");
      setError("");
    }
  }

  async function submit() {
    setBusy(true);
    setError("");

    const { error: insertError } = await createClient()
      .from("reports")
      .insert({ set_id: setId, reason, details: details.trim() || null });

    setBusy(false);

    // 23505 means this person already reported these notes
    if (insertError && insertError.code !== "23505") {
      setError("Could not send your report. Please try again.");
      return;
    }
    onReported();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="report-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onClose();
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-xl border-2 border-ink bg-surface p-0 text-ink shadow-[6px_6px_0_var(--shadow)] backdrop:bg-black/50"
    >
      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (reason && !busy) submit();
        }}
      >
        <div>
          <h2 id="report-title" className="font-heading text-xl font-bold">
            Report these notes
          </h2>
          <p className="mt-2 text-sm text-muted">
            Tell us what is wrong. Notes reported by several different people are hidden until they
            are reviewed. See the{" "}
            <Link
              href="/rules"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-4"
            >
              community rules
            </Link>
            .
          </p>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold">Why are you reporting them?</legend>
          {REASONS.map((r) => (
            <label key={r.value} className="flex items-start gap-3 text-sm">
              <input
                type="radio"
                name="reason"
                className="mt-1"
                value={r.value}
                checked={reason === r.value}
                onChange={() => setReason(r.value)}
              />
              <span>{r.label}</span>
            </label>
          ))}
        </fieldset>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">More details (optional)</span>
          <textarea
            className="nb-input h-24"
            value={details}
            maxLength={500}
            onChange={(e) => setDetails(e.target.value)}
          />
          <span className="mt-1 block text-right text-xs text-muted">{details.length}/500</span>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="nb-btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="nb-btn nb-btn-primary" disabled={!reason || busy}>
            {busy ? "Sending..." : "Send report"}
          </button>
        </div>
      </form>
    </dialog>
  );
}