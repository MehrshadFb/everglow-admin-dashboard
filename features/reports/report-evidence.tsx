import { Card } from "@/components/ui/card";
import { EvidenceViewer } from "@/features/reports/evidence-viewer";
import type { Report } from "@/lib/api/reports";

/**
 * Whether the API lets someone look at all, so that the button is there only when it can work. Whether there is a
 * picture shows only on asking: the API says nothing about a cover beforehand.
 */
export const canViewEvidence = ({ status, holdUntil }: Pick<Report, "status" | "holdUntil">, now: number) =>
  status === "OPEN" || (holdUntil !== null && Date.parse(holdUntil) > now);

export const ReportEvidence = ({ report, now }: { report: Report; now: number }) => {
  // A report about a member has no picture.
  if (report.targetType === "MEMBER") return null;
  const thing = report.targetType === "EVENT" ? "Cover" : "Photo";

  return (
    <Card title={`Reported ${thing}`}>
      {canViewEvidence(report, now) ? (
        <EvidenceViewer
          reportId={report.id}
          thing={thing}
          isHeic={/^image\/hei[cf]$/.test(report.evidence?.contentType ?? "")}
        />
      ) : (
        <p className="text-pretty text-gray-900">
          This report is closed. Its {thing.toLowerCase()} opens only while a hold is set.
        </p>
      )}
    </Card>
  );
};
