/**
 * Candidate universes for the watchlist pipeline, grouped by sector.
 * `quota` is the exact number of picks each sector's Risk/Selection stage
 * must return — quotas sum to 50 (the full watchlist).
 */

export interface SectorDefinition {
  key: string;
  label: string;
  quota: number;
  allocationPercent: number;
  candidates: string[];
}

export const SECTORS: SectorDefinition[] = [
  {
    key: "bigTech",
    label: "Big Tech",
    quota: 20,
    allocationPercent: 40,
    candidates: [
      "AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "TSLA", "AVGO", "AMD",
      "CRM", "ORCL", "QCOM", "ADBE", "INTC", "MU", "PANW", "NOW", "SNOW",
      "AMAT", "LRCX", "PLTR", "ARM", "ASML", "SMCI", "NET",
    ],
  },
  {
    key: "healthcare",
    label: "Healthcare & Biotech",
    quota: 10,
    allocationPercent: 20,
    candidates: [
      "LLY", "NVO", "JNJ", "ABBV", "MRK", "PFE", "AMGN", "ISRG", "REGN",
      "UNH", "VRTX", "GILD", "BMY", "MDT", "TMO",
    ],
  },
  {
    key: "finance",
    label: "Banks & Financials",
    quota: 10,
    allocationPercent: 20,
    candidates: [
      "JPM", "BAC", "V", "MA", "MS", "GS", "BRK.B", "BLK", "C", "WFC",
      "AXP", "SCHW", "PYPL", "COIN", "SPGI",
    ],
  },
  {
    key: "consumer",
    label: "Consumer",
    quota: 5,
    allocationPercent: 10,
    candidates: [
      "COST", "WMT", "MCD", "SBUX", "NKE", "PG", "KO", "PEP", "HD", "TGT",
      "LULU", "CMG",
    ],
  },
  {
    key: "other",
    label: "Specific / Other",
    quota: 5,
    allocationPercent: 10,
    candidates: ["GE", "LMT", "XOM", "CAT", "DE", "RTX", "CVX", "BA", "HON", "UPS"],
  },
];

export const TOTAL_WATCHLIST_SIZE = SECTORS.reduce((sum, s) => sum + s.quota, 0);
