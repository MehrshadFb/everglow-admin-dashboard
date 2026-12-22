import { Card } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";
import { scheduleOf } from "@/features/events/describe-event";
import { EventDay } from "@/features/events/event-day";
import type { EventDetail } from "@/lib/api/events";

export const EventSchedule = ({ event }: { event: EventDetail }) => (
  <Card title="Schedule" description={`Days follow the event’s time zone, ${event.timezone.replaceAll("_", " ")}.`}>
    <Timeline
      entries={scheduleOf(event).map((moment) => ({
        ...moment,
        when: <EventDay at={moment.at} timeZone={event.timezone} />,
      }))}
    />
  </Card>
);
