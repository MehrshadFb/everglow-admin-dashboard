import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { DateTime } from "@/components/ui/time";
import { AccountBans } from "@/features/accounts/account-bans";
import { AccountEvents } from "@/features/accounts/account-events";
import { AccountFacts } from "@/features/accounts/account-facts";
import { AccountFigures } from "@/features/accounts/account-figures";
import { AccountNotes } from "@/features/accounts/account-notes";
import { AccountStatus } from "@/features/accounts/account-status";
import { nameOf, usernameOf } from "@/features/accounts/describe-account";
import { getAccount } from "@/lib/api/accounts";
import { orNotFound } from "@/lib/api/or-not-found";
import { requireStaff } from "@/lib/auth/staff";
import { readId } from "@/lib/read-id";

// Not the person's name: a title stays in the browser's history.
export const metadata: Metadata = { title: "Account" };

const AccountPage = async ({ params }: PageProps<"/accounts/[accountId]">) => {
  await requireStaff();
  const accountId = readId((await params).accountId);
  const account = accountId && (await orNotFound(getAccount(accountId)));
  if (!account) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/accounts", label: "Accounts" }}
        title={nameOf(account)}
        description={
          <>
            {usernameOf(account)} · Joined <DateTime at={account.createdAt} style="date" />
          </>
        }
        actions={<AccountStatus {...account} />}
      />
      <AccountNotes account={account} />
      <AccountFigures account={account} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-6">
          <AccountEvents account={account} />
          <AccountBans account={account} />
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
          <AccountFacts account={account} />
        </div>
      </div>
    </>
  );
};

export default AccountPage;
