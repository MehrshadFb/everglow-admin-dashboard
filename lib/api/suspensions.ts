import "server-only";
import { apiSend } from "@/lib/api/client";
import type {
  PlatformModerationControllerSuspendEventData as SuspendEvent,
  PlatformModerationControllerSuspendUserData as SuspendUser,
  PlatformModerationControllerUnsuspendUserData as UnsuspendUser,
} from "@/lib/api/generated";
import { apiPath } from "@/lib/api/path";

/** Hides an event's content from its members and makes it read-only. Doing it twice changes nothing. */
export const suspendEvent = (eventId: string): Promise<void> =>
  apiSend({
    method: "POST",
    path: apiPath<SuspendEvent>({ url: "/api/v2/admin/events/{eventId}/suspend", path: { eventId } }),
  });

/** Shuts an account out, and suspends the events it organizes alone. Doing it twice changes nothing. */
export const suspendAccount = (userId: string): Promise<void> =>
  apiSend({
    method: "POST",
    path: apiPath<SuspendUser>({ url: "/api/v2/admin/users/{userId}/suspend", path: { userId } }),
  });

/** Lets an account in again. The events suspended with it stay so. Doing it twice changes nothing. */
export const liftSuspension = (userId: string): Promise<void> =>
  apiSend({
    method: "POST",
    path: apiPath<UnsuspendUser>({ url: "/api/v2/admin/users/{userId}/unsuspend", path: { userId } }),
  });
