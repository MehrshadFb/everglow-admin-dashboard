import "server-only";
import type { z } from "zod";
import { apiGet } from "@/lib/api/client";
import type { AccountLookupControllerSearchData as SearchAccounts } from "@/lib/api/generated";
import { zAccountListResponseDto } from "@/lib/api/generated/zod.gen";
import { apiPath } from "@/lib/api/path";

export type AccountPage = z.infer<typeof zAccountListResponseDto>;
export type AccountListItem = AccountPage["items"][number];
export type AccountFilters = NonNullable<SearchAccounts["query"]>;

/** One page of accounts, the newest first. Every call is logged as this person looking at the accounts on it. */
export const listAccounts = (query: AccountFilters): Promise<AccountPage> =>
  apiGet(apiPath<SearchAccounts>({ url: "/api/v2/admin/users", query }), zAccountListResponseDto);
