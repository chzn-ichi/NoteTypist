export const DEFAULT_WPM = 40; // used when we know nothing about the user's speed
export const MIN_WPM = 15;
export const MAX_WPM = 120;
export const MAX_TARGET_WORDS = 1100; // keeps one part under the 8,000 character save limit

export function clampWpm(n: number) {
  if (!Number.isFinite(n)) return DEFAULT_WPM;
  return Math.min(MAX_WPM, Math.max(MIN_WPM, Math.round(n)));
}
export const MIN_CHARS = 200;
export const MAX_CHARS = 40000;
export const MAX_PARTS = 25;
export const MINUTE_OPTIONS = [3, 5, 10] as const;

// ratio = how much of the original the notes keep, measured in words
export const DETAIL_LEVELS = {
  brief: { label: "Brief", ratio: 0.25, hint: "Key ideas only" },
  standard: { label: "Standard", ratio: 0.5, hint: "A balanced summary" },
  thorough: { label: "Thorough", ratio: 0.8, hint: "Almost everything" },
} as const;

export type DetailLevel = keyof typeof DETAIL_LEVELS;

// How many parts will we make?
export function estimateParts(
  sourceWords: number,
  minutes: number,
  detail: DetailLevel,
  wpm: number = DEFAULT_WPM
) {
  const wordsPerPart = wpm * minutes;
  const parts = Math.round((sourceWords * DETAIL_LEVELS[detail].ratio) / wordsPerPart);
  return Math.min(MAX_PARTS, Math.max(1, parts));
}