import { beforeEach, inject, vi } from "vitest";
import { withWorkDatabase } from "@/features/work/database";

vi.mock("@/lib/env", () => ({
  getEnv: () => ({
    APP_BASE_URL: "https://admin.example.com",
    AUTH0_SECRET: "0".repeat(64),
    WORK_DATABASE_URL: inject("workDatabaseUrl"),
  }),
}));

// The types, areas and labels stay: a migration made them, and the tests don't change them.
beforeEach(async () => {
  await withWorkDatabase((db) => db.$executeRaw`TRUNCATE "Member", "Project", "Issue" CASCADE`);
});
