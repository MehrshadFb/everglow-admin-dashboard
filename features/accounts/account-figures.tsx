import { StatRow, StatTile } from "@/components/charts/stat-tile";
import { describeReports, isOwn } from "@/features/accounts/describe-account";
import type { Account } from "@/lib/api/accounts";
import { formatCount } from "@/lib/format-count";

const upheldAside = ({ upheld }: Account["reportsReceived"], tone: "bad" | "plain") =>
  upheld > 0 ? { text: `${formatCount(upheld)} upheld`, tone } : undefined;

/** How much the account is in, and what was said by and about it. */
export const AccountFigures = ({ account }: { account: Account }) => {
  const { eventCount, events, reportsReceived, reportsFiled } = account;
  // Only known when all of its events are here.
  const organized = events.nextCursor
    ? 0
    : events.items.filter(({ accessLevel }) => accessLevel === "ORGANIZER").length;

  return (
    <StatRow>
      <StatTile
        label="Events"
        value={formatCount(eventCount)}
        aside={organized > 0 ? { text: `${formatCount(organized)} organized` } : undefined}
      >
        Including closed ones.
      </StatTile>
      <StatTile
        label="Reports Received"
        value={formatCount(reportsReceived.total)}
        aside={upheldAside(reportsReceived, "bad")}
      >
        {describeReports(reportsReceived) || "About this account or its photos."}
      </StatTile>
      <StatTile
        label="Reports Filed"
        value={formatCount(reportsFiled.total)}
        aside={upheldAside(reportsFiled, "plain")}
      >
        {isOwn(account) ? "Reports you sent." : "Not counting any about you."} {describeReports(reportsFiled)}
      </StatTile>
    </StatRow>
  );
};
