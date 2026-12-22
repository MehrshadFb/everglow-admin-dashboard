import "server-only";
import { cache } from "react";
import type { z } from "zod";
import { ApiError } from "@/lib/api/api-error";
import { apiGet } from "@/lib/api/client";
import type { MetricsControllerGrowthData as GetGrowth } from "@/lib/api/generated";
import { zGrowthMetricsResponseDto } from "@/lib/api/generated/zod.gen";
import { apiPath } from "@/lib/api/path";

/** The days that numbers are about. */
export type Range = {
  from: string;
  to: string;
  days: number;
  /** The first day these numbers were ever recorded. */
  collectedFrom: string | null;
  /** How many of the days have a count. */
  daysCounted: number;
};

export type DayStatus = "COUNTED" | "COUNTED_LATE" | "PARTIAL" | "MISSING" | "BEFORE_COLLECTION";

/** `previous` covers as many days just before, and is null unless every day of both was counted. */
export type Total = {
  /** Null means nobody counted it. It is never the same as 0. */
  value: number | null;
  previous: number | null;
};

/** Null when Everglow didn't answer properly. One failing route must not take the rest of the page with it. */
const read = async <T>(answer: Promise<T>): Promise<T | null> => {
  try {
    return await answer;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // An ApiError holds a code and a status, nothing personal.
    console.error(error.message);
    return null;
  }
};

/** Reads one of the routes with numbers. Cards on one page share a request, as long as they ask for the same days. */
export const rangeReader = <T>(url: string, schema: z.ZodType<T>) =>
  cache((from: string, to: string) => read(apiGet(apiPath({ url, query: { from, to } }), schema)));

/** Read from the accounts that still exist, so it has no gaps and also covers the days before counting started. */
export const getGrowth = rangeReader(
  "/api/v2/admin/metrics/growth" satisfies GetGrowth["url"],
  zGrowthMetricsResponseDto,
);

export type Growth = z.infer<typeof zGrowthMetricsResponseDto>;
