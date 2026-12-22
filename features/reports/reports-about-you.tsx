import Link from "next/link";
import { Note } from "@/components/ui/note";
import { DateTime, TimeAgo } from "@/components/ui/time";
import type { ReportAboutCaller } from "@/lib/api/reports";

/**
 * Reports about the person looking, which another moderator has to handle. The API says only that they exist, so this
 * can't say more: who filed one, or why, would tell the person it is about.
 */
export const ReportsAboutYou = ({ reports, now }: { reports: ReportAboutCaller[]; now: number }) => {
  if (reports.length === 0) return null;
  const handOver = reports.some((report) => report.status === "OPEN" && report.waitsForAnotherModerator);

  return (
    <Note
      tone="amber"
      title={reports.length === 1 ? "1 Report Is About You" : `${reports.length} Reports Are About You`}
    >
      {handOver
        ? "Send the ID to another moderator today. You can’t open it yourself."
        : "Its details are left out here."}
      <ul className="mt-1.5 flex flex-col gap-1">
        {reports.map(({ id, status, createdAt, removalDueAt, waitsForAnotherModerator }) => (
          <li key={id}>
            <span className="font-mono text-[13px] wrap-anywhere">{id}</span>
            {status === "OPEN" ? " · Filed " : " · Closed, filed "}
            <span className="lowercase">
              <TimeAgo at={createdAt} now={now} />
            </span>
            {status === "OPEN" && removalDueAt && (
              <>
                {" · Legal limit "}
                <DateTime at={removalDueAt} />
              </>
            )}
            {!waitsForAnotherModerator && (
              <>
                {" · No other moderator can take it. "}
                <Link href={`/reports/${id}`} prefetch={false} className="font-medium underline">
                  Open Report
                </Link>
              </>
            )}
          </li>
        ))}
      </ul>
    </Note>
  );
};
