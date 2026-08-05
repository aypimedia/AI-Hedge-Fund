import Anthropic from "@anthropic-ai/sdk";
import { anthropic, MODEL } from "./anthropic";
import type { SectorDefinition } from "./sectors";

export interface WatchlistItem {
  ticker: string;
  name: string;
  sector: string;
  convictionScore: number;
  riskLevel: "Low" | "Medium" | "High";
  bullThesis: string;
  bearRisk: string;
}

// JSON Schema for the final Risk & Selection stage. `sector` is deliberately
// omitted here and stamped on afterwards by the caller, since we already
// know which sector pipeline produced each item — no need to trust the
// model to echo it back correctly.
const WATCHLIST_SCHEMA = {
  type: "object",
  properties: {
    watchlist: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ticker: {
            type: "string",
            description: "The stock ticker symbol, exactly as given in the candidate list.",
          },
          name: { type: "string", description: "The company's full name." },
          convictionScore: {
            type: "integer",
            description: "Conviction score from 60 to 99 — higher means stronger conviction.",
          },
          riskLevel: { type: "string", enum: ["Low", "Medium", "High"] },
          bullThesis: {
            type: "string",
            description: "1-2 sentence bull case, grounded in the Research and Debate stages above.",
          },
          bearRisk: {
            type: "string",
            description: "1-2 sentence bear case / key risk, grounded in the Research and Debate stages above.",
          },
        },
        required: ["ticker", "name", "convictionScore", "riskLevel", "bullThesis", "bearRisk"],
        additionalProperties: false,
      },
    },
  },
  required: ["watchlist"],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT =
  "You are an elite equity research team at an AI-run hedge fund, working through a disciplined three-stage process for every sector: Research (fundamentals and catalysts), Debate (bull vs. bear), and Risk & Selection (final picks with conviction and risk scoring). Be specific and ground every claim in concrete, verifiable business facts rather than generic statements. This output is a manually-reviewed watchlist for a human investor, not an instruction to execute trades.";

function firstText(content: Anthropic.ContentBlock[]): string {
  const block = content.find((b) => b.type === "text");
  if (!block || block.type !== "text") {
    throw new Error("Expected a text content block in the model's response");
  }
  return block.text;
}

/**
 * Runs the Research -> Debate -> Risk/Selection chain for a single sector.
 * The three calls share one growing conversation (a real multi-stage
 * reasoning chain, not three independent prompts) so the final stage can
 * reference what Research and Debate actually concluded.
 */
export async function runSectorPipeline(sector: SectorDefinition): Promise<WatchlistItem[]> {
  const messages: Anthropic.MessageParam[] = [];

  // --- Stage 1: Research ---
  messages.push({
    role: "user",
    content: `SECTOR: ${sector.label}
CANDIDATE UNIVERSE (${sector.candidates.length} tickers): ${sector.candidates.join(", ")}

Stage 1 — Research. For each candidate ticker, give a brief (2-3 sentence) assessment of its fundamental strength, growth catalysts, and competitive position. Be concrete.`,
  });

  const research = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 6000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high" },
    system: SYSTEM_PROMPT,
    messages,
  });
  messages.push({ role: "assistant", content: research.content });

  // --- Stage 2: Debate ---
  messages.push({
    role: "user",
    content:
      "Stage 2 — Debate. For each candidate, argue the strongest bull case and the strongest bear case. Be specific about what would have to go right vs. wrong.",
  });

  const debate = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 6000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high" },
    system: SYSTEM_PROMPT,
    messages,
  });
  messages.push({ role: "assistant", content: debate.content });

  // --- Stage 3: Risk & Selection (structured output — guaranteed valid JSON) ---
  messages.push({
    role: "user",
    content: `Stage 3 — Risk & Selection. Based on the Research and Debate above, select EXACTLY ${sector.quota} of the ${sector.candidates.length} candidates for the final watchlist — the ${sector.quota} you have the highest conviction in. For each selected stock, assign a Risk Level (Low, Medium, or High) and a conviction score (60-99). Write the bull thesis and bear risk as 1-2 sentence summaries grounded in what you argued above. Return exactly ${sector.quota} items — no more, no fewer.`,
  });

  const risk = await anthropic.messages.create({
    model: MODEL,
    // max_tokens caps thinking + output JSON combined, and larger sectors
    // (Big Tech's quota of 20 vs. 5-10 elsewhere) need more room for both —
    // scale with quota instead of using one fixed budget for every sector.
    max_tokens: 2048 + sector.quota * 500,
    thinking: { type: "adaptive" },
    output_config: {
      // "medium" here (vs. "high" for Research/Debate) — this stage is
      // selecting and formatting conclusions already reached above, not
      // doing fresh deep reasoning, so it needs less thinking budget and
      // leaves more of max_tokens free for the actual JSON output.
      effort: "medium",
      format: { type: "json_schema", schema: WATCHLIST_SCHEMA },
    },
    system: SYSTEM_PROMPT,
    messages,
  });

  let parsed: { watchlist: Omit<WatchlistItem, "sector">[] };
  try {
    parsed = JSON.parse(firstText(risk.content));
  } catch (err) {
    throw new Error(
      `${sector.label}: failed to parse Risk/Selection stage output as JSON (${(err as Error).message})`
    );
  }

  let items: WatchlistItem[] = parsed.watchlist.map((item) => ({
    ...item,
    sector: sector.label,
  }));

  if (items.length > sector.quota) {
    // Defensive clamp — schema can't enforce array length, so keep the
    // highest-conviction picks if the model returned a few extra.
    items = items.slice().sort((a, b) => b.convictionScore - a.convictionScore).slice(0, sector.quota);
  } else if (items.length < sector.quota) {
    throw new Error(`${sector.label}: expected ${sector.quota} picks, got ${items.length}`);
  }

  return items;
}
