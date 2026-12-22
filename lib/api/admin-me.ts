import "server-only";
import type { z } from "zod";
import { apiGet } from "@/lib/api/client";
import type { PlatformAccountControllerGetMeData as GetMe } from "@/lib/api/generated";
import { zPlatformAccountResponseDto } from "@/lib/api/generated/zod.gen";
import { apiPath } from "@/lib/api/path";

export type Staff = z.infer<typeof zPlatformAccountResponseDto>;

/** The signed-in person as the API knows them. It refuses anyone without a platform role. */
export const getAdminMe = (): Promise<Staff> =>
  apiGet(apiPath<GetMe>({ url: "/api/v2/admin/me" }), zPlatformAccountResponseDto);
