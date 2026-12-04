"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import WriteNotes from "@/components/WriteNotes";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  DEFAULT_WPM,
  DETAIL_LEVELS,
  MAX_CHARS,
  MAX_WPM,
  MIN_CHARS,
  MIN_WPM,
  MINUTE_OPTIONS,
  clampWpm,
  estimateParts,
  type DetailLevel,
} from "@/lib/notes/config";
import type { Plan, PlanPart, WritePart } from "@/lib/notes/types";
import FileDrop from "@/components/FileDrop";
import type { Extracted } from "@/lib/text/extract";
import { useTypingSpeed } from "@/hooks/useTypingSpeed";
import { SAMPLE_NOTES } from "@/lib/samples";


type DraftPart = PlanPart & { include: boolean };
type Step = "input" | "planning" | "review" | "write";

const DRAFT_KEY = "notetypist-draft";

export default function NewNotes() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("input");
  const [text, setText] = useState("");
  const [minutes, setMinutes] = useState<number>(5);
  const [detail, setDetail] = useState<DetailLevel>("standard");
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [title, setTitle] = useState("");
  const [parts, setParts] = useState<DraftPart[]>([]);
  const [chunks, setChunks] = useState<string[]>([]);
  const [writeParts, setWriteParts] = useState<WritePart[]>([]);
  const [fileInfo, setFileInfo] = useState<{ name: string; note?: string } | null>(null);
  const [pendingFile, setPendingFile] = useState<(Extracted & { fileName: string }) | null>(null);
  const justSaved = useRef(false);
  const speed = useTypingSpeed();
  const [wpmText, setWpmText] = useState<string | null>(null); // null means use the measured speed

  // Puts the form back to a blank start
  function resetAll() {
    setStep("input");
    setText("");
    setMinutes(5);
    setDetail("standard");
    setError("");
    setNeedsLogin(false);
    setTitle("");
    setParts([]);
    setChunks([]);
    setWriteParts([]);
    setFileInfo(null);
    setPendingFile(null);
    setWpmText(null);
  }

  // After a save, when this page gets hidden by navigating away, start fresh for next time
  useLayoutEffect(() => {
    return () => {
      if (justSaved.current) {
        justSaved.current = false;
        resetAll();
      }
    };
  }, []);

  // Restore what the user typed before they were sent to log in
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      sessionStorage.removeItem(DRAFT_KEY); // use it once
      const d = JSON.parse(raw);
      /* eslint-disable react-hooks/set-state-in-effect -- copying saved browser storage into the form */
      if (typeof d.text === "string") setText(d.text);
      if ((MINUTE_OPTIONS as readonly number[]).includes(d.minutes)) setMinutes(d.minutes);
      if (d.detail in DETAIL_LEVELS) setDetail(d.detail);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // storage unavailable or damaged: just start with an empty form
    }
  }, []);

  function saveDraft() {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ text, minutes, detail }));
    } catch {
      // if storage is blocked or full, the user simply types again
    }
  }

  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const tooShort = trimmed.length < MIN_CHARS;
  const tooLong = text.length > MAX_CHARS;
  // The speed we use: what the user typed, or the measured one
  const typedWpm = wpmText === null ? NaN : parseInt(wpmText, 10);
  const wpm = Number.isFinite(typedWpm) ? clampWpm(typedWpm) : speed.wpm;
  const estParts = estimateParts(words, minutes, detail, wpm);

  
  async function makePlan() {
    setError("");
    setNeedsLogin(false);

    // Not logged in? Keep what they typed, send them to log in, and bring them back here
    const { data: auth } = await createClient().auth.getUser();
    if (!auth.user) {
      saveDraft();
      router.push("/login?next=%2Fnew");
      return;
    }

    setStep("planning");

    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, minutes, detail, wpm }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      setNeedsLogin(res.status === 401);
      setStep("input");
      return;
    }

    const plan: Plan = data.plan;
    setTitle(plan.title);
    setChunks(data.chunks as string[]);
    setParts(plan.parts.map((p) => ({ ...p, include: true })));
    setStep("review");
  }

  function updatePart(id: string, changes: Partial<DraftPart>) {
    setParts((all) => all.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  }

  function applyFile(r: Extracted & { fileName: string }) {
    setText(r.text);
    setFileInfo({ name: r.fileName, note: r.note });
  }

  function handleFileLoaded(r: Extracted & { fileName: string }) {
    // Only ask if there is already text that would be lost
    if (text.trim()) setPendingFile(r);
    else applyFile(r);
  }

  // Turns the chosen parts into parts with their slice of the source text
  function startWriting() {
    const chosen = parts.filter((p) => p.include);
    setWriteParts(
      chosen.map((p) => ({
        id: p.id,
        title: p.title,
        keyItems: p.keyItems,
        sourceWords: p.sourceWords,
        source: chunks.slice(p.fromChunk - 1, p.toChunk).join("\n\n"),
      }))
    );
    setStep("write");
  }

  // ---------- Waiting for the plan ----------
  if (step === "planning") {
    return (
      <div className="nb-card">
        <h2 className="font-heading text-2xl font-bold">Planning your notes...</h2>
        <p className="mt-2 text-muted">
          Reading your document and splitting it into parts. This can take 10 to 30 seconds.
        </p>
      </div>
    );
  }

  // ---------- Writing the notes ----------
  if (step === "write") {
    return (
      <WriteNotes
        title={title}
        parts={writeParts}
        minutes={minutes}
        wpm={wpm}
        onBack={() => setStep("review")}
        onSaved={() => {
          justSaved.current = true;
        }}
      />
    );
  }

  // ---------- Review the plan ----------
  if (step === "review") {
    const chosen = parts.filter((p) => p.include);

    return (
      <div className="space-y-6">
        <div>
          <input
            className="nb-input font-heading text-2xl font-bold"
            aria-label="Title of your notes"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <p className="mt-2 text-muted">
            {chosen.length} of {parts.length} parts selected, about {chosen.length * minutes} minutes
            of typing. Rename parts or skip the ones you do not need.
          </p>
        </div>

        <ol className="space-y-4">
          {parts.map((p, i) => (
            <li key={p.id} className={`nb-card ${p.include ? "" : "opacity-50"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-heading text-lg font-bold">Part {i + 1}</span>
                <input
                  className="nb-input min-w-0 flex-1"
                  aria-label={`Title of part ${i + 1}`}
                  value={p.title}
                  onChange={(e) => updatePart(p.id, { title: e.target.value })}
                />
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={p.include}
                    onChange={(e) => updatePart(p.id, { include: e.target.checked })}
                  />
                  Include
                </label>
              </div>

              <p className="mt-3 text-sm text-muted">
                From about {p.sourceWords} words of your document
              </p>

              {p.keyItems.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.keyItems.slice(0, 6).map((k) => (
                    <span key={k} className="rounded-full border-2 border-ink px-3 py-0.5 text-sm">
                      {k}
                    </span>
                  ))}
                  {p.keyItems.length > 6 && (
                    <span className="px-1 py-0.5 text-sm text-muted">
                      +{p.keyItems.length - 6} more key items
                    </span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          <button className="nb-btn" onClick={() => setStep("input")}>
            Back to my text
          </button>
          <button
            className="nb-btn nb-btn-primary"
            onClick={startWriting}
            disabled={chosen.length === 0}
          >
            Generate notes
          </button>
        </div>
      </div>
    );
  }

  // ---------- Paste your text and choose settings ----------
  return (
    <>
    <div className="space-y-7">
      <div className="space-y-3">
        <FileDrop onLoaded={handleFileLoaded} />

        {fileInfo && (
          <p className="text-sm text-muted">
            Loaded {fileInfo.name}. {fileInfo.note} Check the text below and delete anything you do
            not need.
          </p>
        )}

        <label htmlFor="source" className="mt-2 block font-semibold">
          Your study material
        </label>
        <textarea
          id="source"
          className="nb-input h-72"
          placeholder="Or paste a lesson, a chapter, or your class notes here..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p className="text-sm text-muted">
          {words} words.{" "}
          {tooShort && words > 0 && `Add at least ${MIN_CHARS} characters.`}
          {tooLong &&
            `Too long: ${text.length.toLocaleString()} characters, and the limit is ${MAX_CHARS.toLocaleString()}. Delete the parts you do not need.`}
        </p>
      </div>

      <div>
        <p className="mb-2 font-semibold">Minutes per part</p>
        <div className="flex flex-wrap gap-3">
          {MINUTE_OPTIONS.map((m) => (
            <button
              key={m}
              className={m === minutes ? "nb-btn nb-btn-primary" : "nb-btn"}
              onClick={() => setMinutes(m)}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 font-semibold">How much detail?</p>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(DETAIL_LEVELS) as DetailLevel[]).map((d) => (
            <button
              key={d}
              className={d === detail ? "nb-btn nb-btn-primary" : "nb-btn"}
              onClick={() => setDetail(d)}
            >
              {DETAIL_LEVELS[d].label}
              <span className="block text-xs font-normal opacity-80">{DETAIL_LEVELS[d].hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="wpm" className="mb-2 block font-semibold">
          Your typing speed
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <input
            id="wpm"
            type="number"
            inputMode="numeric"
            min={MIN_WPM}
            max={MAX_WPM}
            className="nb-input"
            style={{ width: "6rem" }}
            value={wpmText ?? String(speed.wpm)}
            onChange={(e) => setWpmText(e.target.value)}
            onBlur={() => {
              if (wpmText === null) return;
              const n = parseInt(wpmText, 10);
              setWpmText(Number.isFinite(n) ? String(clampWpm(n)) : null);
            }}
          />
          <span className="text-sm text-muted">words per minute</span>
          {wpmText !== null && (
            <button type="button" className="nb-link" onClick={() => setWpmText(null)}>
              Use my measured speed
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-muted">
          {wpmText !== null ? (
            "Using the speed you entered."
          ) : speed.source === "history" ? (
            `Measured from your last ${speed.sessions} typing ${speed.sessions === 1 ? "session" : "sessions"}. Parts are sized so that the minutes you choose match your speed.`
          ) : speed.loggedIn ? (
            <>
              No typing history yet, so we assume {DEFAULT_WPM} wpm.{" "}
              <Link
                href={`/type/${SAMPLE_NOTES[0].id}`}
                className="font-semibold underline underline-offset-4"
              >
                Type a sample
              </Link>{" "}
              and we will measure yours.
            </>
          ) : (
            `Log in and we will measure your real speed. Until then we assume ${DEFAULT_WPM} wpm.`
          )}
        </p>
      </div>


      {words > 0 && !tooShort && (
        <p className="rounded-lg border-2 border-ink bg-surface px-4 py-3">
          About <b>{estParts}</b> {estParts === 1 ? "part" : "parts"}, roughly{" "}
          <b>{estParts * minutes} minutes</b> of typing in total.
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-[#111111]">
          {error}{" "}
          {needsLogin && (
            <Link
              href="/login?next=%2Fnew"
              onClick={saveDraft}
              className="font-semibold underline underline-offset-4"
            >
              Log in
            </Link>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button className="nb-btn nb-btn-primary" onClick={makePlan} disabled={tooShort || tooLong}>
          Plan my notes
        </button>
        {tooShort && (
          <span className="text-sm text-muted">
            {words === 0
              ? "Paste some text or choose a file first."
              : `Add a little more text: at least ${MIN_CHARS} characters.`}
          </span>
        )}
        {tooLong && (
          <span className="text-sm text-muted">
            The text is too long. Delete the parts you do not need.
          </span>
        )}
      </div>
    </div>

    <ConfirmDialog
      open={pendingFile !== null}
      title="Replace your text?"
      message={`The text in the box will be replaced with the text from ${pendingFile?.fileName ?? "this file"}.`}
      confirmLabel="Replace"
      onConfirm={() => {
        if (pendingFile) applyFile(pendingFile);
        setPendingFile(null);
      }}
      onCancel={() => setPendingFile(null)}
    />
    </>
  );
}