import { Card } from "@/components/ui/card";
import { CopyId } from "@/components/ui/copy-id";
import { DetailsList } from "@/components/ui/details-list";
import { describeSubject } from "@/features/reports/describe-report";
import { ReportedEvent } from "@/features/reports/reported-event";
import type { Report } from "@/lib/api/reports";

const kinds = { PHOTO: "Photo", MEMBER: "Member", EVENT: "Event" };
const subjects = { PHOTO: "Added By", MEMBER: "Member", EVENT: "Cover Set By" };
const queues = { PLATFORM: "Platform", ORGANIZERS: "Organizers" };

/** "Photo, JPEG, 3.4 MB". */
const describeFile = ({ targetType, photoId, evidence }: Report) => {
  const format = evidence?.contentType?.replace(/^image\//, "").toUpperCase();
  const size = evidence?.sizeBytes ? `${(evidence.sizeBytes / 1024 / 1024).toFixed(1)} MB` : null;
  const kind = targetType === "PHOTO" && !photoId ? "Photo (deleted)" : kinds[targetType];
  return [kind, format, size].filter(Boolean).join(", ");
};

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const ReportDetails = ({ report }: { report: Report }) => {
  const subjectId = report.reportedUserId ?? report.evidence?.subjectUserId;
  // An event report names someone only when the event had a cover.
  const hasSubject = report.targetType !== "EVENT" || Boolean(report.evidence?.subjectUserId);

  return (
    <Card title="Details">
      <DetailsList
        details={[
          { label: "Reported", value: describeFile(report) },
          { label: "Event", value: <ReportedEvent report={report} /> },
          ...(hasSubject ? [{ label: subjects[report.targetType], value: capitalized(describeSubject(report)) }] : []),
          ...(subjectId ? [{ label: "Their Account ID", value: <CopyId id={subjectId} of="Account" /> }] : []),
          {
            label: "Reporter’s Account ID",
            value: report.reporterId ? <CopyId id={report.reporterId} of="Reporter’s Account" /> : "A deleted account",
          },
          { label: "Queue", value: queues[report.queue] },
          { label: "Report ID", value: <CopyId id={report.id} of="Report" /> },
        ]}
      />
      <div className="flex flex-col gap-1">
        <h3 className="text-[13px] leading-4.5 text-gray-900">Reporter’s Note</h3>
        {report.note ? (
          <blockquote className="max-w-[80ch] text-pretty wrap-anywhere whitespace-pre-wrap">
            “{report.note}”
          </blockquote>
        ) : (
          <p>They didn’t leave one.</p>
        )}
      </div>
    </Card>
  );
};
