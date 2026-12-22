import { Card } from "@/components/ui/card";
import { DecisionForm } from "@/features/reports/decision-form";
import { describeCase, describeClosing } from "@/features/reports/describe-report";
import { verdictsFor } from "@/features/reports/verdicts";
import type { Report } from "@/lib/api/reports";

const targets = { PHOTO: "photo", MEMBER: "member", EVENT: "event" };

type ReportDecisionProps = { report: Report; staffId: string; now: number };

export const ReportDecision = ({ report, staffId, now }: ReportDecisionProps) => {
  const isOpen = report.status === "OPEN";

  return (
    <Card
      title="Decision"
      description={isOpen ? `Closes every open report on this ${targets[report.targetType]}.` : undefined}
    >
      <DecisionForm
        reportId={report.id}
        eventId={report.eventId}
        about={describeCase(report)}
        verdicts={isOpen ? verdictsFor(report, now) : []}
        closing={isOpen ? null : describeClosing(report, staffId)}
      />
    </Card>
  );
};
