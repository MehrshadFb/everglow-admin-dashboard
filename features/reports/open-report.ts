import "server-only";
import { ApiError } from "@/lib/api/api-error";
import { getReport, type Report } from "@/lib/api/reports";

type Opened = { status: "open-to-you"; report: Report } | { status: "about-you" } | { status: "not-found" };

/** Opens a report, which the API logs. Two refusals have an answer of their own; anything else is an error. */
export const openReport = async (reportId: string): Promise<Opened> => {
  try {
    return { status: "open-to-you", report: await getReport(reportId) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.code === "CANNOT_HANDLE_OWN_REPORT") return { status: "about-you" };
    if (error.status === 404 && error.code === "NOT_FOUND") return { status: "not-found" };
    throw error;
  }
};
