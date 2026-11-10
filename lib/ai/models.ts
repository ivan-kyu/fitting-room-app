// Which model handles each AI job. Precedence: Admin's saved choice > MODEL_<JOB> env var > default.
export const AI_JOBS = {
  lookMaker: {
    label: "Look maker",
    default: "google/gemini-nano-banana-2.1",
    suggestions: [
      "google/gemini-nano-banana-2.1",
      "google/gemini-3.1-flash-image",
      "google/gemini-3-pro-image",
      "google/gemini-3.1-flash-lite-image",
    ],
  },
  lookCheck: { label: "Look check", default: "google/gemini-3.5-flash-lite", suggestions: ["google/gemini-3.5-flash-lite", "anthropic/claude-haiku-5.5"] },
  stylist: { label: "Stylist", default: "anthropic/claude-haiku-5.5", suggestions: ["anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite"] },
  photoCheck: { label: "Photo check", default: "anthropic/claude-haiku-5.5", suggestions: ["anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite"] },
  catalogCheck: { label: "Catalog check", default: "anthropic/claude-haiku-5.5", suggestions: ["anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite"] },
  storeCheck: { label: "Store check", default: "anthropic/claude-haiku-5.5", suggestions: ["anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite"] },
  storeSummary: { label: "Store summary", default: "anthropic/claude-haiku-5.5", suggestions: ["anthropic/claude-haiku-5.5", "google/gemini-3.5-flash-lite"] },
} as const;

export type AiJob = keyof typeof AI_JOBS;
export const AI_JOB_IDS = Object.keys(AI_JOBS) as AiJob[];

export function modelFor(job: AiJob, saved?: unknown): string {
  const choice = (saved as Record<string, string> | null | undefined)?.[job];
  return choice || process.env[`MODEL_${job.toUpperCase()}`] || AI_JOBS[job].default;
}
