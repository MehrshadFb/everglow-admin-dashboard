import "server-only";
import { z } from "zod";
import { apiGet } from "@/lib/api/client";

/** Written by hand until the generated client includes this route. */
const staffSchema = z.object({
  id: z.uuid(),
  name: z.string().nullable(),
  username: z.string().nullable(),
  role: z.enum(["MODERATOR", "ADMIN"]),
});

export type Staff = z.infer<typeof staffSchema>;

/** The signed-in person as the API knows them. It refuses anyone without a platform role. */
export const getAdminMe = (): Promise<Staff> => apiGet("/api/v2/admin/me", staffSchema);
