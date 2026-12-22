import { beforeEach, inject, vi } from "vitest";
import { withWorkDatabase } from "@/features/work/database";

vi.mock("@/lib/env", () => ({ getEnv: () => ({ WORK_DATABASE_URL: inject("workDatabaseUrl") }) }));

beforeEach(async () => {
  await withWorkDatabase((db) => db.$executeRaw`TRUNCATE "Member" CASCADE`);
});
