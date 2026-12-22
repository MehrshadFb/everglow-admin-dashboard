import "server-only";
import { z } from "zod";
import { apiGet, apiSend } from "@/lib/api/client";
import type {
  PlatformModerationControllerGetReportData as GetReport,
  PlatformModerationControllerListReportsData as ListReports,
  PlatformModerationControllerResolveReportData as ResolveReport,
} from "@/lib/api/generated";
import {
  zPlatformReportListItemDto,
  zPlatformReportListResponseDto,
  zPlatformReportResponseDto,
  zReportClosedReason,
  zReportEscalation,
} from "@/lib/api/generated/zod.gen";
import { apiPath } from "@/lib/api/path";

/**
 * For values that only explain a report, which Everglow keeps adding to. One this dashboard hasn't heard of reads as
 * UNKNOWN, because refusing it would shut the whole queue, legal deadlines included. A new reason or status is still
 * refused: what a moderator may do depends on those.
 */
const orUnknown = <T extends z.ZodType>(known: T) => known.or(z.string().transform(() => "UNKNOWN" as const));

const explanations = {
  escalationReasons: z.array(orUnknown(zReportEscalation)),
  closedReason: orUnknown(zReportClosedReason).nullable(),
};

const reportSchema = zPlatformReportResponseDto.extend(explanations);
const reportPageSchema = zPlatformReportListResponseDto.extend({
  items: z.array(zPlatformReportListItemDto.extend(explanations)),
});

export type Report = z.infer<typeof reportSchema>;
export type ReportPage = z.infer<typeof reportPageSchema>;
export type ReportListItem = ReportPage["items"][number];
export type ReportAboutCaller = ReportPage["aboutCaller"][number];
export type ReportFilters = NonNullable<ListReports["query"]>;

/** One page of a queue, oldest first. The API logs which reports it showed to whom. */
export const listReports = (query: ReportFilters): Promise<ReportPage> =>
  apiGet(apiPath<ListReports>({ url: "/api/v2/admin/reports", query }), reportPageSchema);

/** One report. Every call is logged as this person opening it, so call it once per page view and never ahead of one. */
export const getReport = (reportId: string): Promise<Report> =>
  apiGet(apiPath<GetReport>({ url: "/api/v2/admin/reports/{reportId}", path: { reportId } }), reportSchema);

/** Decides a report. It closes every open report on the same target, and the API does what the verdict says. */
export const resolveReport = (reportId: string, body: ResolveReport["body"]): Promise<void> =>
  apiSend({
    method: "PATCH",
    path: apiPath<ResolveReport>({ url: "/api/v2/admin/reports/{reportId}", path: { reportId } }),
    body,
  });
