"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Refusal } from "@/components/ui/confirm-dialog";
import { describeRefusal } from "@/features/reports/refusals";
import { ApiError } from "@/lib/api/api-error";
import { zReportHoldReason } from "@/lib/api/generated/zod.gen";
import { recordAuthorityReport, releaseHold, resolveReport, setHold } from "@/lib/api/reports";
import { suspendAccount, suspendEvent } from "@/lib/api/suspensions";

/**
 * Anyone can call these with anything: a browser sends the values. So each checks their shape, and the API decides
 * whether this person may do it. The guard has already refused a request from another site or without a session.
 */
const run = async <T>(schema: z.ZodType<T>, input: unknown, change: (values: T) => Promise<void>) => {
  const values = schema.safeParse(input);
  if (!values.success) return describeRefusal({ code: "INVALID", status: 400 });

  try {
    await change(values.data);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const refusal = describeRefusal(error);
    // A refusal is an everyday answer. An outage belongs in the log: the message has a code and a status only.
    if (error.status === null || error.status >= 500) console.error(error.message);
    return refusal;
  }
  // Shows the page as it is now, together with the answer.
  refresh();
  return null;
};

const verdictSchema = z.union([
  z.object({ reportId: z.uuid(), action: z.enum(["REMOVE_PHOTO", "DISMISS"]) }),
  z.object({ reportId: z.uuid(), action: z.literal("REMOVE_MEMBER"), photos: z.enum(["KEEP", "DELETE"]) }),
]);

export const decideReport = async (input: z.infer<typeof verdictSchema>): Promise<Refusal | null> =>
  run(verdictSchema, input, ({ reportId, ...verdict }) => resolveReport(reportId, verdict));

const eventSchema = z.object({ eventId: z.uuid() });

export const suspendReportedEvent = async (input: z.infer<typeof eventSchema>): Promise<Refusal | null> =>
  run(eventSchema, input, ({ eventId }) => suspendEvent(eventId));

const accountSchema = z.object({ userId: z.uuid() });

export const suspendReportedAccount = async (input: z.infer<typeof accountSchema>): Promise<Refusal | null> =>
  run(accountSchema, input, ({ userId }) => suspendAccount(userId));

const holdSchema = z.object({ reportId: z.uuid(), until: z.iso.datetime(), reason: zReportHoldReason });

export const holdReport = async (input: z.infer<typeof holdSchema>): Promise<Refusal | null> =>
  run(holdSchema, input, ({ reportId, ...hold }) => setHold(reportId, hold));

const reportSchema = z.object({ reportId: z.uuid() });

export const releaseReport = async (input: z.infer<typeof reportSchema>): Promise<Refusal | null> =>
  run(reportSchema, input, ({ reportId }) => releaseHold(reportId));

const authoritySchema = z.object({
  reportId: z.uuid(),
  reference: z.string().trim().min(1).max(100),
  submittedAt: z.iso.datetime(),
});

export const recordReferral = async (input: z.infer<typeof authoritySchema>): Promise<Refusal | null> =>
  run(authoritySchema, input, ({ reportId, ...body }) => recordAuthorityReport(reportId, body));
