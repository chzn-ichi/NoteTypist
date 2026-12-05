"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import IconButton from "@/components/IconButton";
import { useDismiss } from "@/hooks/useDismiss";
import { createClient } from "@/lib/supabase/client";

const PAGE = 12;

type Row = {
  id: string;
  title: string;
  subject: string | null;
  description: string | null;
  minutes: number;
  copies_count: number;
  note_parts: { count: number }[];
};

type Sort = "new" | "popular";

const SORTS: { value: Sort; label: string }[] = [
  { value: "new", label: "Newest" },
  { value: "popular", label: "Most copied" },
];

export default function LibraryList() {
  const [input, setInput] = useState(""); // what the user is typing
  const [query, setQuery] = useState(""); // what we actually search for
  const [sort, setSort] = useState<Sort>("new");
  const [sortOpen, setSortOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [rows, setRows] = useState<Row[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const sortRef = useRef<HTMLDivElement>(null);

  useDismiss(sortOpen, sortRef, () => setSortOpen(false));

  // Wait until the user stops typing for 300ms before searching.
  // Characters that have a special meaning in search filters are replaced with spaces.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(input.trim().replace(/[%_,()\\*"']/g, " ").trim());
      setLimit(PAGE);
    }, 300);
    return () => clearTimeout(t);
  }, [input]);

  useEffect(() => {
    const id = ++requestId.current;

    async function load() {
      setLoading(true);
      setError("");

      let q = createClient()
        .from("note_sets")
        .select("id, title, subject, description, minutes, copies_count, note_parts(count)")
        .eq("is_public", true)
        .eq("moderation_status", "ok");

      if (query) {
        q = q.or(
          `title.ilike."*${query}*",subject.ilike."*${query}*",description.ilike."*${query}*"`
        );
      }

      q =
        sort === "popular"
          ? q.order("copies_count", { ascending: false }).order("published_at", { ascending: false })
          : q.order("published_at", { ascending: false });

      // Ask for one extra row, so we know whether there is a next page
      const { data, error: queryError } = await q.limit(limit + 1);

      if (id !== requestId.current) return; // a newer search started, ignore this late answer
      setLoading(false);

      if (queryError || !data) {
        setError("Could not load the library. Please try again.");
        return;
      }
      const list = data as unknown as Row[];
      setHasMore(list.length > limit);
      setRows(list.slice(0, limit));
    }
    load();
  }, [query, sort, limit]);

  function chooseSort(value: Sort) {
    setSort(value);
    setLimit(PAGE);
    setSortOpen(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Search the library</span>
            <input
              type="search"
              className="nb-input"
              placeholder="Search by topic, subject or title"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>

          <div className="relative" ref={sortRef}>
            <IconButton
              label="Sort the library"
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((o) => !o)}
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
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
            </IconButton>

            {sortOpen && (
              <div className="nb-menu" role="menu" aria-label="Sort by" style={{ width: "11rem" }}>
                {SORTS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sort === s.value}
                    className="nb-menu-item"
                    onClick={() => chooseSort(s.value)}
                  >
                    <span aria-hidden="true" className="inline-block w-5">
                      {sort === s.value ? "✓" : ""}
                    </span>
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="mt-2 text-sm text-muted">
          {sort === "new" ? "Newest first" : "Most copied first"}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-[#111111]">
          {error}
        </p>
      )}

      {loading && rows.length === 0 && !error && <p className="text-muted">Loading...</p>}

      {!loading && !error && rows.length === 0 && (
        <div className="nb-card">
          <h2 className="font-heading text-xl font-bold">
            {query ? "No notes match your search" : "Nothing here yet"}
          </h2>
          <p className="mt-2 text-muted">
            {query
              ? "Try a shorter search, or a different word for the topic."
              : "Be the first to share. Open one of your note sets and choose Share to library."}
          </p>
          {!query && (
            <Link href="/notes" className="nb-btn nb-btn-primary mt-5">
              My notes
            </Link>
          )}
        </div>
      )}

      <ul className="grid gap-5 sm:grid-cols-2">
        {rows.map((r) => {
          const parts = r.note_parts?.[0]?.count ?? 0;
          return (
            <li key={r.id}>
              <Link href={`/library/${r.id}`} className="block h-full">
                <article className="nb-card h-full">
                  {r.subject && (
                    <span className="inline-block rounded-full border-2 border-ink bg-pri px-3 py-0.5 text-xs font-semibold text-[#111111]">
                      {r.subject}
                    </span>
                  )}
                  <h2 className="mt-2 font-heading text-lg font-bold">{r.title}</h2>
                  {r.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{r.description}</p>
                  )}
                  <p className="mt-3 text-sm text-muted">
                    {parts} {parts === 1 ? "part" : "parts"}, about {parts * r.minutes} minutes,
                    copied {r.copies_count} {r.copies_count === 1 ? "time" : "times"}
                  </p>
                </article>
              </Link>
            </li>
          );
        })}
      </ul>

      {hasMore && (
        <button
          type="button"
          className="nb-btn"
          disabled={loading}
          onClick={() => setLimit((n) => n + PAGE)}
        >
          {loading ? "Loading..." : "Show more"}
        </button>
      )}
    </div>
  );
}