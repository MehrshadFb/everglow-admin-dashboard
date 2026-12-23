import "server-only";
import { z } from "zod";
import { apiGet, apiSend } from "@/lib/api/client";
import type {
  PlatformModerationControllerGetReportData as GetReport,
  PlatformModerationControllerListReportsData as ListReports,
  PlatformModerationControllerRecordAuthorityReportData as RecordAuthorityReport,
  PlatformModerationControllerReleaseHoldData as ReleaseHold,
  PlatformModerationControllerResolveReportData as ResolveReport,
  PlatformModerationControllerSetHoldData as SetHold,
} from "@/lib/api/generated";
import {
  zPlatformReportListItemDto,
  zPlatformReportListResponseDto,
  zPlatformReportResponseDto,
  zReportClosedReason,
  zReportEscalation,
} from "@/lib/api/generated/zod.gen";
import { orUnknown } from "@/lib/api/or-unknown";
import { apiPath } from "@/lib/api/path";

/**
 * A new reason or status is refused, unlike these: what a moderator may do depends on those. Refusing these would shut
 * the whole queue, legal deadlines included.
 */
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

/** One page of the reports. The API logs which ones it showed to whom. */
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

/** Keeps a report and its evidence until then, in place of any hold it has. That can also make a hold shorter. */
export const setHold = (reportId: string, body: SetHold["body"]): Promise<void> =>
  apiSend({
    method: "PUT",
    path: apiPath<SetHold>({ url: "/api/v2/admin/reports/{reportId}/hold", path: { reportId } }),
    body,
  });

/** What a page showed about a hold. The API refuses a release when it is no longer so. */
export type ShownHold = Pick<Report, "status" | "authorityReportedAt"> &
  Omit<ReleaseHold["query"], "authorityReportedAt">;

/** Ends a hold. A report that went to the authorities stays held until a year after that. */
export const releaseHold = (reportId: string, { authorityReportedAt, ...shown }: ShownHold): Promise<void> =>
  apiSend({
    method: "DELETE",
    path: apiPath<ReleaseHold>({
      url: "/api/v2/admin/reports/{reportId}/hold",
      path: { reportId },
      query: { ...shown, authorityReportedAt: authorityReportedAt ?? undefined },
    }),
  });

/** Writes down that a report went to the authorities, in place of the number the page showed, and holds it for a year. */
export const recordAuthorityReport = (reportId: string, body: RecordAuthorityReport["body"]): Promise<void> =>
  apiSend({
    method: "PUT",
    path: apiPath<RecordAuthorityReport>({
      url: "/api/v2/admin/reports/{reportId}/authority-report",
      path: { reportId },
    }),
    body,
  });
