"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import PartProgress from "@/components/PartProgress";
import ShareDialog from "@/components/ShareDialog";
import { createClient } from "@/lib/supabase/client";
import { countWords } from "@/lib/text/prepare";

type PartInfo = {
  id: string;
  position: number;
  title: string;
  text: string;
  done: boolean;
  bestWpm: number;
};

type Sharing = {
  isPublic: boolean;
  hidden: boolean;
  subject: string;
  description: string;
  copies: number;
  isCopy: boolean;
  copiedFrom: string | null;
};

type State =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "missing" }
  | { status: "ready"; title: string; minutes: number; parts: PartInfo[]; sharing: Sharing };

export default function SetView({ setId }: { setId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [deleteError, setDeleteError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [renameError, setRenameError] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        setState({ status: "guest" });
        return;
      }

      // "user_id" matters: public sets of other people are readable too, but this page is for your own
      const { data: set } = await supabase
        .from("note_sets")
        .select(
          "title, minutes, is_public, moderation_status, subject, description, copies_count, is_copy, copied_from"
        )
        .eq("id", setId)
        .eq("user_id", auth.user.id)
        .maybeSingle();
      const { data: parts } = await supabase
        .from("note_parts")
        .select("id, position, title, text")
        .eq("set_id", setId)
        .eq("user_id", auth.user.id)
        .order("position");

      if (!set || !parts || parts.length === 0) {
        setState({ status: "missing" });
        return;
      }

      const ids = parts.map((p: { id: string }) => p.id);
      const { data: sessions } = await supabase
        .from("typing_sessions")
        .select("note_id, wpm")
        .in("note_id", ids);

      const best: Record<string, number> = {};
      for (const s of (sessions ?? []) as { note_id: string; wpm: number }[]) {
        best[s.note_id] = Math.max(best[s.note_id] ?? 0, s.wpm);
      }

      setState({
        status: "ready",
        title: set.title,
        minutes: set.minutes,
        sharing: {
          isPublic: set.is_public,
          hidden: set.moderation_status === "hidden",
          subject: set.subject ?? "",
          description: set.description ?? "",
          copies: set.copies_count ?? 0,
          isCopy: set.is_copy ?? false,
          copiedFrom: set.copied_from ?? null,
        },
        parts: (parts as { id: string; position: number; title: string; text: string }[]).map((p) => ({
          ...p,
          done: p.id in best,
          bestWpm: best[p.id] ?? 0,
        })),
      });
    }
    load();
  }, [setId]);

  async function deleteSet() {
    setDeleting(true);
    setDeleteError("");

    const { error } = await createClient().from("note_sets").delete().eq("id", setId);

    if (error) {
      setDeleting(false);
      setConfirmOpen(false);
      setDeleteError("Could not delete. Please try again.");
      return;
    }
    router.push("/notes");
  }

  function startRename(current: string) {
    setDraft(current);
    setRenameError("");
    setEditing(true);
  }

  async function saveRename(current: string) {
    const name = draft.trim();
    if (name === current) {
      setEditing(false);
      return;
    }
    if (name.length < 1 || name.length > 120) {
      setRenameError("The name must be 1 to 120 characters.");
      return;
    }

    setSavingTitle(true);
    const { error } = await createClient().from("note_sets").update({ title: name }).eq("id", setId);
    setSavingTitle(false);

    if (error) {
      setRenameError("Could not rename. Please try again.");
      return;
    }
    setState((s) => (s.status === "ready" ? { ...s, title: name } : s));
    setEditing(false);
  }

  async function publish(subject: string, description: string) {
    setShareBusy(true);
    setShareError("");

    const cleanSubject = subject.trim();
    const cleanDescription = description.trim();

    const { error } = await createClient()
      .from("note_sets")
      .update({
        is_public: true,
        subject: cleanSubject,
        description: cleanDescription || null,
        published_at: new Date().toISOString(),
      })
      .eq("id", setId);

    setShareBusy(false);

    if (error) {
      setShareError("Could not share these notes. Please try again.");
      return;
    }
    setState((s) =>
      s.status === "ready"
        ? {
            ...s,
            sharing: { ...s.sharing, isPublic: true, subject: cleanSubject, description: cleanDescription },
          }
        : s
    );
    setShareOpen(false);
  }

  async function unshare() {
    setShareBusy(true);
    setShareError("");

    const { error } = await createClient()
      .from("note_sets")
      .update({ is_public: false })
      .eq("id", setId);

    setShareBusy(false);

    if (error) {
      setShareError("Could not stop sharing. Please try again.");
      return;
    }
    setState((s) =>
      s.status === "ready" ? { ...s, sharing: { ...s.sharing, isPublic: false } } : s
    );
  }

  if (state.status === "loading") return <p className="mt-6 text-muted">Loading...</p>;

  if (state.status === "guest") {
    return (
      <div className="nb-card mt-6">
        <h2 className="font-heading text-xl font-bold">Log in to see these notes</h2>
        <Link href="/login" className="nb-btn nb-btn-primary mt-5">
          Log in
        </Link>
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <div className="nb-card mt-6">
        <h2 className="font-heading text-xl font-bold">Notes not found</h2>
        <p className="mt-2 text-muted">They may have been deleted, or they belong to another account.</p>
        <Link href="/notes" className="nb-btn nb-btn-primary mt-5">
          My notes
        </Link>
      </div>
    );
  }

  const { title, minutes, parts, sharing } = state;
  const typed = parts.filter((p) => p.done).length;
  const nextUp = parts.findIndex((p) => !p.done); // first part you have not typed
  const segments = parts.map((p) => ({
    href: `/notes/${setId}/${p.position}`,
    title: p.title,
    done: p.done,
  }));

  return (
    <>
      <div className="mt-6 space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveRename(title);
                }}
                className="flex flex-wrap items-center gap-3"
              >
                <input
                  className="nb-input min-w-0 flex-1 font-heading text-2xl font-bold"
                  aria-label="Name of your notes"
                  value={draft}
                  maxLength={120}
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setRenameError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(false);
                  }}
                />
                <button type="submit" className="nb-btn nb-btn-primary" disabled={savingTitle}>
                  {savingTitle ? "Saving..." : "Save"}
                </button>
                <button type="button" className="nb-link" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h1 className="font-heading text-4xl font-bold">
                  <button
                    type="button"
                    title="Click to rename"
                    className="cursor-text text-left hover:underline hover:decoration-dashed hover:decoration-1 hover:underline-offset-8"
                    onClick={() => startRename(title)}
                  >
                    {title}
                  </button>
                </h1>
                <button type="button" className="nb-link" onClick={() => startRename(title)}>
                  Rename
                </button>
              </div>
            )}
            {renameError && (
              <p
                role="alert"
                className="mt-2 rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]"
              >
                {renameError}
              </p>
            )}
            <p className="mt-2 text-muted">
              {parts.length} {parts.length === 1 ? "part" : "parts"}, about {parts.length * minutes}{" "}
              minutes of typing. {typed} of {parts.length} typed.
            </p>
          </div>

          <button
            type="button"
            className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-err text-[#111111] shadow-[3px_3px_0_var(--shadow)] transition-all duration-100 hover:-translate-x-px hover:-translate-y-px hover:shadow-[4px_4px_0_var(--shadow)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-acc"
            aria-label="Delete these notes"
            title="Delete these notes"
            onClick={() => setConfirmOpen(true)}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
          </button>
        </div>

        {deleteError && (
          <p
            role="alert"
            className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]"
          >
            {deleteError}
          </p>
        )}

        <PartProgress segments={segments} currentIndex={nextUp} />

        <div className="flex flex-col items-start gap-3">
          {nextUp === -1 ? (
            <>
              <p className="font-semibold">You typed every part. Great work!</p>
              <Link href={`/notes/${setId}/1`} className="nb-btn nb-btn-primary">
                Type again from part 1
              </Link>
            </>
          ) : (
            <Link
              href={`/notes/${setId}/${parts[nextUp].position}`}
              className="nb-btn nb-btn-primary"
            >
              {typed === 0 ? "Start part 1" : `Continue with part ${nextUp + 1}`}
            </Link>
          )}
        </div>

        <section
          aria-labelledby="sharing-title"
          className="rounded-lg border-2 border-ink bg-surface px-4 py-4"
        >
          <h2 id="sharing-title" className="font-heading text-lg font-bold">
            Sharing
          </h2>

          {sharing.isCopy ? (
            <p className="mt-1 text-sm text-muted">
              This is a copy of notes from the library, so it cannot be shared again. You can still
              type it and keep it for yourself.
              {sharing.copiedFrom && (
                <>
                  {" "}
                  <Link
                    href={`/library/${sharing.copiedFrom}`}
                    className="font-semibold underline underline-offset-4"
                  >
                    View the original
                  </Link>
                  .
                </>
              )}
            </p>
          ) : sharing.hidden ? (
            <p className="mt-1 text-sm text-muted">
              These notes were hidden from the public library after being reported. They are still
              yours, and nobody else can see them.
            </p>
          ) : sharing.isPublic ? (
            <>
              <p className="mt-1 text-sm text-muted">
                Shared in the public library under <b className="text-ink">{sharing.subject}</b>.
                Copied {sharing.copies} {sharing.copies === 1 ? "time" : "times"}.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link href={`/library/${setId}`} className="nb-btn">
                  View in library
                </Link>
                <button type="button" className="nb-link" onClick={unshare} disabled={shareBusy}>
                  {shareBusy ? "Working..." : "Stop sharing"}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">
                Private. Only you can see these notes. Share them so other students can find and
                copy them.
              </p>
              <button
                type="button"
                className="nb-btn mt-3"
                onClick={() => {
                  setShareError("");
                  setShareOpen(true);
                }}
              >
                Share to library
              </button>
            </>
          )}

          {shareError && !shareOpen && (
            <p
              role="alert"
              className="mt-3 rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]"
            >
              {shareError}
            </p>
          )}
        </section>

        <ol className="space-y-3">
          {parts.map((p, i) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-lg border-2 border-ink bg-surface px-4 py-3"
            >
              <div>
                <p className="font-semibold">
                  Part {i + 1}: {p.title}
                </p>
                <p className="text-sm text-muted">
                  {countWords(p.text)} words,{" "}
                  {p.done ? `typed, best ${p.bestWpm} wpm` : "not typed yet"}
                </p>
              </div>
              <Link href={`/notes/${setId}/${p.position}`} className="nb-btn">
                {p.done ? "Type again" : "Type"}
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete these notes?"
        message={
          sharing.isPublic
            ? `This will permanently delete "${title}" and all of its parts, and remove it from the public library. Copies other students already made stay with them. Your typing history stays.`
            : `This will permanently delete "${title}" and all of its parts. Your typing history stays.`
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={deleteSet}
        onCancel={() => setConfirmOpen(false)}
      />

      <ShareDialog
        open={shareOpen}
        initialSubject={sharing.subject}
        initialDescription={sharing.description}
        busy={shareBusy}
        error={shareError}
        onShare={publish}
        onCancel={() => setShareOpen(false)}
      />
    </>
  );
}