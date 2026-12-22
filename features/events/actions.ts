"use server";

import { z } from "zod";
import type { Refusal } from "@/components/ui/confirm-dialog";
import { runChange } from "@/features/changes/run-change";
import { titleProblem } from "@/features/events/event-title";
import * as edits from "@/lib/api/event-edits";
import * as api from "@/lib/api/suspensions";

const schema = z.object({ eventId: z.uuid() });
type Input = z.infer<typeof schema>;

export const suspendEvent = async (input: Input): Promise<Refusal | null> =>
  runChange(schema, input, ({ eventId }) => api.suspendEvent(eventId));

export const restoreEvent = async (input: Input): Promise<Refusal | null> =>
  runChange(schema, input, ({ eventId }) => api.restoreEvent(eventId));

export const endReview = async (input: Input): Promise<Refusal | null> =>
  runChange(schema, input, ({ eventId }) => api.endReview(eventId));

const titleSchema = schema.extend({ title: z.string().refine((title) => titleProblem(title, "") === null) });

export const editTitle = async (input: z.infer<typeof titleSchema>): Promise<Refusal | null> =>
  runChange(titleSchema, input, ({ eventId, title }) => edits.editTitle(eventId, title));

export const removeCover = async (input: Input): Promise<Refusal | null> =>
  runChange(schema, input, ({ eventId }) => edits.removeCover(eventId));
