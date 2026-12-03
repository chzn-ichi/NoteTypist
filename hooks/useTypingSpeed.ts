"use client";

import { useEffect, useState } from "react";
import { DEFAULT_WPM, clampWpm } from "@/lib/notes/config";
import { createClient } from "@/lib/supabase/client";

export type SpeedInfo = {
  wpm: number;
  source: "history" | "default";
  sessions: number; // how many sessions the number is based on
  loggedIn: boolean;
};

export function useTypingSpeed(): SpeedInfo {
  const [info, setInfo] = useState<SpeedInfo>({
    wpm: DEFAULT_WPM,
    source: "default",
    sessions: 0,
    loggedIn: false,
  });

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return; // logged out: keep the default

      const { data } = await supabase
        .from("typing_sessions")
        .select("wpm, accuracy")
        .order("created_at", { ascending: false })
        .limit(10);

      // Only count careful sessions, so a few sloppy rushes do not inflate the number
      const speeds = ((data ?? []) as { wpm: number; accuracy: number }[])
        .filter((s) => s.accuracy >= 85 && s.wpm > 0)
        .map((s) => s.wpm)
        .sort((a, b) => a - b);

      if (speeds.length === 0) {
        setInfo({ wpm: DEFAULT_WPM, source: "default", sessions: 0, loggedIn: true });
        return;
      }

      // The median is the middle value, so one lucky or unlucky session does not skew it
      const mid = Math.floor(speeds.length / 2);
      const median = speeds.length % 2 ? speeds[mid] : (speeds[mid - 1] + speeds[mid]) / 2;

      setInfo({ wpm: clampWpm(median), source: "history", sessions: speeds.length, loggedIn: true });
    }
    load();
  }, []);

  return info;
}