/**
 * Poverty Nowcast API Endpoint
 *
 * GET /api/nowcast/poverty
 * Returns the current national poverty estimate (poverty_quarterly.json)
 */

import { NextRequest } from "next/server";
import { withApiMiddleware, successResponse, errorResponse } from "../../middleware";
import fs from "fs";
import path from "path";

async function handler(req: NextRequest, context: { tier: string }) {
  try {
    // Current estimate: measured ENAHO quarters plus the Qhawarina estimate of the quarters not yet measured
    const dataPath = path.join(process.cwd(), "public", "assets", "data", "poverty_quarterly.json");

    if (!fs.existsSync(dataPath)) {
      return errorResponse("Poverty estimate not available", "DATA_NOT_FOUND", 404);
    }

    const data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
    const quarters: any[] = data.nowcast ?? [];
    const yearEnd = quarters.filter(q => String(q.quarter).endsWith("T4")).slice(-1)[0];

    const response = {
      indicator: "poverty",
      nowcast: {
        national: yearEnd ? {
          poverty_rate: yearEnd.nowcast,
          lower: yearEnd.lower,
          upper: yearEnd.upper,
          target_year: Number(String(yearEnd.quarter).slice(0, 4)),
          unit: "% of population",
          note: "Four-quarter rate at the fourth quarter, equal to the calendar-year rate",
        } : undefined,
        quarters,
      },
      last_measured: data.last_quarter,
      model: { name: "Quarterly blend", method: data.metadata?.model },
      backtest_rmse_by_quarter_pp: data.metadata?.pseudo_oos_rmse_by_quarter_pp,
      metadata: {
        source: data.metadata?.source,
        measured_through: data.metadata?.measured_through,
      },
    };

    return successResponse(response, {
      tier: context.tier,
      cache: "public, max-age=7200", // Cache for 2 hours (updates less frequently)
    });
  } catch (error: any) {
    console.error("Poverty API Error:", error);
    return errorResponse("Failed to fetch poverty nowcast", "FETCH_ERROR", 500);
  }
}

export const GET = withApiMiddleware(handler);
