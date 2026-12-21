import { z } from "zod";

/** Every variable the server needs. Add one here and in .env.example in the same change. */
const envSchema = z.object({
  EVERGLOW_API_URL: z.url({ protocol: /^https?$/ }),
});

export type Env = z.infer<typeof envSchema>;

/** Returns the checked variables, or throws naming each bad one. Never prints a value: some are secrets. */
export const readEnv = (source: Record<string, string | undefined>): Env => {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
  throw new Error(`Missing or invalid environment variables: ${names.join(", ")}. See .env.example.`);
};
