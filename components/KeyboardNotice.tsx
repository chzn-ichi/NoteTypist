"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// True on devices where the main input is a finger, like phones and tablets
function subscribe(callback: () => void) {
  const query = window.matchMedia("(pointer: coarse)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export default function KeyboardNotice() {
  const touchDevice = useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false // on the server, show nothing
  );
  const [gotKey, setGotKey] = useState(false);

  // If a real key is pressed, a keyboard is connected, so the notice is not needed
  useEffect(() => {
    const onKey = () => setGotKey(true);
    window.addEventListener("keydown", onKey, { once: true });
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!touchDevice || gotKey) return null;

  return (
    <div
      role="note"
      className="mb-6 rounded-lg border-2 border-ink bg-pri px-4 py-3 text-sm text-[#111111]"
    >
      <b>Typing practice needs a keyboard.</b> On a phone or tablet, connect a keyboard, or open
      NoteTypist on a computer. If a keyboard is already connected, just start typing and this
      message will go away.
    </div>
  );
}