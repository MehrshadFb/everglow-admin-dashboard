"use server";

import { z } from "zod";
import type { Refusal } from "@/components/ui/confirm-dialog";
import { runChange } from "@/features/changes/run-change";
import { zReportHoldReason } from "@/lib/api/generated/zod.gen";
import { recordAuthorityReport, releaseHold, resolveReport, setHold } from "@/lib/api/reports";
import { suspendEvent } from "@/lib/api/suspensions";

const verdictSchema = z.union([
  z.object({ reportId: z.uuid(), action: z.enum(["REMOVE_PHOTO", "DISMISS"]) }),
  z.object({ reportId: z.uuid(), action: z.literal("REMOVE_MEMBER"), photos: z.enum(["KEEP", "DELETE"]) }),
]);

export const decideReport = async (input: z.infer<typeof verdictSchema>): Promise<Refusal | null> =>
  runChange(verdictSchema, input, ({ reportId, ...verdict }) => resolveReport(reportId, verdict));

const eventSchema = z.object({ eventId: z.uuid() });

export const suspendReportedEvent = async (input: z.infer<typeof eventSchema>): Promise<Refusal | null> =>
  runChange(eventSchema, input, ({ eventId }) => suspendEvent(eventId));

const holdSchema = z.object({ reportId: z.uuid(), until: z.iso.datetime(), reason: zReportHoldReason });

export const holdReport = async (input: z.infer<typeof holdSchema>): Promise<Refusal | null> =>
  runChange(holdSchema, input, ({ reportId, ...hold }) => setHold(reportId, hold));

const reportSchema = z.object({ reportId: z.uuid() });

export const releaseReport = async (input: z.infer<typeof reportSchema>): Promise<Refusal | null> =>
  runChange(reportSchema, input, ({ reportId }) => releaseHold(reportId));

const authoritySchema = z.object({
  reportId: z.uuid(),
  reference: z.string().trim().min(1).max(100),
  submittedAt: z.iso.datetime(),
});

export const recordReferral = async (input: z.infer<typeof authoritySchema>): Promise<Refusal | null> =>
  runChange(authoritySchema, input, ({ reportId, ...body }) => recordAuthorityReport(reportId, body));
