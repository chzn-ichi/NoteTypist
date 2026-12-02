import { GoogleGenAI } from "@google/genai";

// Temporary Google-side problems are worth retrying. Anything else (bad key, quota, bad request) is not.
const RETRY_STATUSES = [500, 503, 504];
const ATTEMPTS_PER_MODEL = 3;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const statusOf = (err: unknown) => (err as { status?: number }).status ?? 0;

// Every AI call in the app goes through this one function.
export async function generateText({
  system,
  prompt,
  json = false,
}: {
  system: string;
  prompt: string;
  json?: boolean;
}): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add it to .env.local and restart the server.");
  }

  const ai = new GoogleGenAI({ apiKey });

  // The main model first, then the backup model if you set one
  const models = [
    process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite",
    process.env.GEMINI_FALLBACK_MODEL,
  ].filter((m): m is string => Boolean(m));

  let lastError: unknown;

  for (const model of models) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: system,
            temperature: json ? 0.2 : 0.4,
            ...(json ? { responseMimeType: "application/json" } : {}),
          },
        });

        const text = response.text;
        if (!text) throw new Error("The AI returned an empty answer.");
        return text;
      } catch (err) {
        lastError = err;
        if (!RETRY_STATUSES.includes(statusOf(err))) throw err; // not temporary: stop right away

        console.warn(`Gemini (${model}) returned ${statusOf(err)}, attempt ${attempt} of ${ATTEMPTS_PER_MODEL}.`);
        if (attempt < ATTEMPTS_PER_MODEL) await sleep(1500 * 2 ** (attempt - 1)); // waits 1.5s, then 3s
      }
    }
  }

  throw lastError;
}