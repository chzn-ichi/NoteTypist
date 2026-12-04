"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Props = {
  open: boolean;
  initialSubject: string;
  initialDescription: string;
  busy?: boolean;
  error?: string;
  onShare: (subject: string, description: string) => void;
  onCancel: () => void;
};

export default function ShareDialog({
  open,
  initialSubject,
  initialDescription,
  busy = false,
  error = "",
  onShare,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [subject, setSubject] = useState(initialSubject);
  const [description, setDescription] = useState(initialDescription);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Start with the saved values each time the form opens
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSubject(initialSubject);
      setDescription(initialDescription);
      setAgreed(false);
    }
  }

  const canShare = subject.trim().length > 0 && agreed && !busy;

  return (
    <dialog
      ref={ref}
      aria-labelledby="share-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onCancel();
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-xl border-2 border-ink bg-surface p-0 text-ink shadow-[6px_6px_0_var(--shadow)] backdrop:bg-black/50"
    >
      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (canShare) onShare(subject, description);
        }}
      >
        <div>
          <h2 id="share-title" className="font-heading text-xl font-bold">
            Share to the public library
          </h2>
          <p className="mt-2 text-sm text-muted">
            Other students will be able to find, read and copy these notes. Only the notes are
            shared. Your original file or text is never uploaded or shown.
          </p>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Subject</span>
          <input
            className="nb-input"
            value={subject}
            maxLength={60}
            required
            placeholder="For example: Information security"
            onChange={(e) => setSubject(e.target.value)}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Short description (optional)</span>
          <textarea
            className="nb-input h-24"
            value={description}
            maxLength={300}
            placeholder="What do these notes cover?"
            onChange={(e) => setDescription(e.target.value)}
          />
          <span className="mt-1 block text-right text-xs text-muted">{description.length}/300</span>
        </label>

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>
            I understand that anyone can read and copy these notes. I have the right to share them,
            and they contain no private or personal information. I have read the{" "}
            <Link
              href="/rules"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-4"
            >
              community rules
            </Link>
            .
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="nb-btn" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="nb-btn nb-btn-primary" disabled={!canShare}>
            {busy ? "Sharing..." : "Share notes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}