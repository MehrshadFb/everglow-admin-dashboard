import "server-only";
import { z } from "zod";
import { apiGet } from "@/lib/api/client";
import type { EventLookupControllerSearchData as SearchEvents } from "@/lib/api/generated";
import { zEventListItemDto, zEventListResponseDto, zEventStatus, zGalleryState } from "@/lib/api/generated/zod.gen";
import { orUnknown } from "@/lib/api/or-unknown";
import { apiPath } from "@/lib/api/path";

const eventPageSchema = zEventListResponseDto.extend({
  items: z.array(
    zEventListItemDto
      // The page doesn't show it, so a new plan must not shut the list.
      .omit({ plan: true })
      .extend({ status: orUnknown(zEventStatus), galleryState: orUnknown(zGalleryState) }),
  ),
});

export type EventPage = z.infer<typeof eventPageSchema>;
export type EventListItem = EventPage["items"][number];
export type EventFilters = NonNullable<SearchEvents["query"]>;

/** One page of events, the newest first. Every call is logged as this person looking at the events on it. */
export const listEvents = (query: EventFilters): Promise<EventPage> =>
  apiGet(apiPath<SearchEvents>({ url: "/api/v2/admin/events", query }), eventPageSchema);
