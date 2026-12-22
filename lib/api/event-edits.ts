import "server-only";
import { apiSend } from "@/lib/api/client";
import type {
  PlatformModerationControllerEditEventData as EditEvent,
  PlatformModerationControllerRemoveCoverData as RemoveCover,
} from "@/lib/api/generated";
import { apiPath } from "@/lib/api/path";

/** Sends the title alone. The dashboard can't see an event's description, so it must not write over it. */
export const editTitle = (eventId: string, title: string): Promise<void> =>
  apiSend({
    method: "PATCH",
    path: apiPath<EditEvent>({ url: "/api/v2/admin/events/{eventId}", path: { eventId } }),
    body: { title } satisfies EditEvent["body"],
  });

/** Deletes an event's cover. Without one, nothing happens and it still counts as done. */
export const removeCover = (eventId: string): Promise<void> =>
  apiSend({
    method: "DELETE",
    path: apiPath<RemoveCover>({ url: "/api/v2/admin/events/{eventId}/cover", path: { eventId } }),
  });
