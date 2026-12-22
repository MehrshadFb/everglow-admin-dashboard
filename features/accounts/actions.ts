"use server";

import { z } from "zod";
import type { Refusal } from "@/components/ui/confirm-dialog";
import { runChange } from "@/features/changes/run-change";
import * as api from "@/lib/api/suspensions";

const schema = z.object({ userId: z.uuid() });

export const suspendAccount = async (input: z.infer<typeof schema>): Promise<Refusal | null> =>
  runChange(schema, input, ({ userId }) => api.suspendAccount(userId));

export const liftSuspension = async (input: z.infer<typeof schema>): Promise<Refusal | null> =>
  runChange(schema, input, ({ userId }) => api.liftSuspension(userId));
