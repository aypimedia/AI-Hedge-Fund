import Anthropic from "@anthropic-ai/sdk";

// Reads ANTHROPIC_API_KEY from the environment automatically.
export const anthropic = new Anthropic();

// Configurable via env so the pipeline can be swapped to claude-opus-5 (or
// another model) without a code change. Defaults to claude-sonnet-5 — near-
// Opus quality on this kind of structured analytical task, at a fraction of
// the cost, which matters here since one watchlist generation fires 15
// Claude calls (5 sectors x Research/Debate/Risk).
export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";
