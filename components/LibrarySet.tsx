"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { countWords } from "@/lib/text/prepare";
import ReportDialog from "@/components/ReportDialog";
import IconButton from "@/components/IconButton";

type Part = { id: string; position: number; title: string; text: string };

type State =
  | { status: "loading" }
  | { status: "missing" }
  | {
      status: "ready";
      set: {
        title: string;
        subject: string | null;
        description: string | null;
        minutes: number;
        copies: number;
      };
      parts: Part[];
      loggedIn: boolean;
      isOwner: boolean;
      myCopyId: string | null; // your own copy of this set, if you already made one
    };

export default function LibrarySet({ setId }: { setId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      // Only a set that is public and not hidden counts as "in the library"
      const { data: set } = await supabase
        .from("note_sets")
        .select("user_id, title, subject, description, minutes, copies_count")
        .eq("id", setId)
        .eq("is_public", true)
        .eq("moderation_status", "ok")
        .maybeSingle();

      if (!set) {
        setState({ status: "missing" });
        return;
      }

      const { data: parts } = await supabase
        .from("note_parts")
        .select("id, position, title, text")
        .eq("set_id", setId)
        .order("position");

      if (!parts || parts.length === 0) {
        setState({ status: "missing" });
        return;
      }

      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;

      let myCopyId: string | null = null;
      if (user && set.user_id !== user.id) {
        const { data: mine } = await supabase
          .from("note_sets")
          .select("id")
          .eq("copied_from", setId)
          .eq("user_id", user.id)
          .limit(1);
        myCopyId = mine?.[0]?.id ?? null;
      }

      setState({
        status: "ready",
        set: {
          title: set.title,
          subject: set.subject,
          description: set.description,
          minutes: set.minutes,
          copies: set.copies_count ?? 0,
        },
        parts: parts as Part[],
        loggedIn: !!user,
        isOwner: !!user && set.user_id === user.id,
        myCopyId,
      });
    }
    load();
  }, [setId]);

  async function copySet() {
    setCopying(true);
    setCopyError("");

    const { data, error } = await createClient().rpc("copy_public_set", { source_set: setId });

    if (error || !data) {
      setCopying(false);
      setCopyError("Could not copy these notes. Please try again.");
      return;
    }

    const newId = data as string;
    setState((s) => (s.status === "ready" ? { ...s, myCopyId: newId } : s));
    setCopying(false);
    router.push(`/notes/${newId}`);
  }

  if (state.status === "loading") return <p className="text-muted">Loading...</p>;

  if (state.status === "missing") {
    return (
      <div className="nb-card">
        <h2 className="font-heading text-xl font-bold">Notes not available</h2>
        <p className="mt-2 text-muted">
          These notes may have been made private or removed by their owner.
        </p>
        <Link href="/library" className="nb-btn nb-btn-primary mt-5">
          Back to the library
        </Link>
      </div>
    );
  }

  const { set, parts, loggedIn, isOwner, myCopyId } = state;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {set.subject && (
            <span className="inline-block rounded-full border-2 border-ink bg-pri px-3 py-0.5 text-xs font-semibold text-[#111111]">
              {set.subject}
            </span>
          )}
          <h1 className="mt-3 font-heading text-4xl font-bold">{set.title}</h1>
          {set.description && <p className="mt-3 text-lg text-muted">{set.description}</p>}
          <p className="mt-3 text-sm text-muted">
            {parts.length} {parts.length === 1 ? "part" : "parts"}, about {parts.length * set.minutes}{" "}
            minutes of typing, copied {set.copies} {set.copies === 1 ? "time" : "times"}.
          </p>
        </div>

        {!isOwner && (
          <IconButton
            label={
              reported
                ? "You reported these notes"
                : loggedIn
                  ? "Report these notes"
                  : "Log in to report these notes"
            }
            disabled={reported}
            onClick={() =>
              loggedIn
                ? setReportOpen(true)
                : router.push(`/login?next=${encodeURIComponent(`/library/${setId}`)}`)
            }
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
              <line x1="4" y1="22" x2="4" y2="15" />
            </svg>
          </IconButton>
        )}
      </div>

      <div className="flex flex-col items-start gap-3">
        {isOwner ? (
          <>
            <p className="font-semibold">These are your notes.</p>
            <Link href={`/notes/${setId}`} className="nb-btn nb-btn-primary">
              Open and manage
            </Link>
          </>
        ) : myCopyId ? (
          <>
            <p className="font-semibold">You already copied these notes.</p>
            <Link href={`/notes/${myCopyId}`} className="nb-btn nb-btn-primary">
              Open my copy
            </Link>
          </>
        ) : loggedIn ? (
          <>
            <button type="button" className="nb-btn nb-btn-primary" onClick={copySet} disabled={copying}>
              {copying ? "Copying..." : "Copy to my notes"}
            </button>
            <p className="text-sm text-muted">
              You get your own copy in My notes, where you can rename it and type it. The original
              stays as it is.
            </p>
          </>
        ) : (
          <>
            <Link
              href={`/login?next=${encodeURIComponent(`/library/${setId}`)}`}
              className="nb-btn nb-btn-primary"
            >
              Log in to copy these notes
            </Link>
            <p className="text-sm text-muted">You can read everything below without an account.</p>
          </>
        )}

        {copyError && (
          <p
            role="alert"
            className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]"
          >
            {copyError}
          </p>
        )}

        {reported && (
          <p role="status" className="text-sm text-muted">
            Thank you. Your report was sent.
          </p>
        )}
      </div>

      <section aria-labelledby="parts-title">
        <h2 id="parts-title" className="font-heading text-xl font-bold">
          Read the notes
        </h2>
        <div className="mt-4 space-y-3">
          {parts.map((p, i) => (
            <details key={p.id} className="rounded-lg border-2 border-ink bg-surface px-4 py-3">
              <summary className="cursor-pointer font-semibold">
                Part {i + 1}: {p.title}
                <span className="ml-3 text-sm font-normal text-muted">
                  {countWords(p.text)} words
                </span>
              </summary>
              <p className="mt-3 font-mono text-sm leading-relaxed">{p.text}</p>
            </details>
          ))}
        </div>
      </section>

      <ReportDialog
        open={reportOpen}
        setId={setId}
        onClose={() => setReportOpen(false)}
        onReported={() => setReported(true)}
      />
    </div>
  );
}