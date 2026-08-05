import { NextResponse } from "next/server";
import { SECTORS } from "@/lib/sectors";
import { runSectorPipeline, type WatchlistItem } from "@/lib/pipeline";

// 5 sectors x 3 chained Claude calls per generation — give the function
// room on Vercel. Requires a Pro plan (or Fluid Compute) if it exceeds the
// Hobby plan's default limit.
export const maxDuration = 60;

export async function POST() {
  const results = await Promise.allSettled(SECTORS.map((sector) => runSectorPipeline(sector)));

  const watchlist: WatchlistItem[] = [];
  const failures: string[] = [];

  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      watchlist.push(...result.value);
    } else {
      failures.push(`${SECTORS[i].label}: ${(result.reason as Error).message}`);
    }
  });

  if (failures.length > 0) {
    console.error("Watchlist generation errors:", failures);
    return NextResponse.json(
      {
        error: "One or more sector pipelines failed to generate.",
        details: failures,
        watchlist, // partial results from sectors that did succeed
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ watchlist });
}
