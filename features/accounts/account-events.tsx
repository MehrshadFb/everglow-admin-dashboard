import { PageLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AccountEventTable } from "@/features/accounts/account-event-table";
import type { Account } from "@/lib/api/accounts";

export const AccountEvents = ({ account: { id, eventCount, events } }: { account: Account }) => (
  <Card
    title="Events"
    description={
      events.nextCursor
        ? `The last ${events.items.length} of ${eventCount.toLocaleString("en-US")} they joined.`
        : "The last joined first. Photos are never shown here."
    }
    action={events.nextCursor && <PageLink href={`/accounts/${id}/events`}>View All Events</PageLink>}
  >
    {events.items.length > 0 ? (
      <AccountEventTable events={events.items} />
    ) : (
      <p className="text-gray-900">They aren’t in any event.</p>
    )}
  </Card>
);
