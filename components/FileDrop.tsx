"use client";

import { useRef, useState } from "react";
import {
  ExtractError,
  MAX_FILE_BYTES,
  extractFromFile,
  type Extracted,
} from "@/lib/text/extract";

type Props = {
  onLoaded: (result: Extracted & { fileName: string }) => void;
};

export default function FileDrop({ onLoaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(""); // the file name while we read it
  const [error, setError] = useState("");

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");

    if (file.size > MAX_FILE_BYTES) {
      setError(`That file is ${Math.round(file.size / 1024 / 1024)} MB. The limit is 15 MB.`);
      return;
    }

    setReading(file.name);
    try {
      const result = await extractFromFile(file);
      onLoaded({ ...result, fileName: file.name });
    } catch (e) {
      if (e instanceof ExtractError) {
        setError(e.message);
      } else {
        console.error("File reading failed:", e);
        setError("Could not read this file. Please try another one.");
      }
    } finally {
      setReading("");
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFile(e.dataTransfer.files[0]);
      }}
      className={`rounded-xl border-2 border-dashed border-ink px-5 py-6 text-center transition-colors ${
        dragging ? "bg-pri/30" : "bg-surface"
      }`}
    >
      <p className="font-heading text-lg font-bold">
        {reading ? `Reading ${reading}...` : "Drop a file here"}
      </p>
      <p className="mt-1 text-sm text-muted">
        PDF, Word (.docx) or text, up to 15 MB. The file stays on your computer, and only its text
        is used when you plan your notes.
      </p>

      <button
        type="button"
        className="nb-btn mt-4"
        disabled={!!reading}
        onClick={() => inputRef.current?.click()}
      >
        Choose a file
      </button>

      <input
        ref={inputRef}
        type="file"
        hidden
        accept=".pdf,.docx,.txt,.md"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = ""; // so choosing the same file again still works
        }}
      />

      <div aria-live="polite">
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}