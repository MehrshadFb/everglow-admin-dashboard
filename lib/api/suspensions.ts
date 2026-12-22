import "server-only";
import { apiSend } from "@/lib/api/client";
import type { PlatformModerationControllerSuspendEventData as SuspendEvent } from "@/lib/api/generated";
import { apiPath } from "@/lib/api/path";

/** Hides an event's content from its members and makes it read-only. Doing it twice changes nothing. */
export const suspendEvent = (eventId: string): Promise<void> =>
  apiSend({
    method: "POST",
    path: apiPath<SuspendEvent>({ url: "/api/v2/admin/events/{eventId}/suspend", path: { eventId } }),
  });
