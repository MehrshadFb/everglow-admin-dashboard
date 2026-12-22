import Link from "next/link";
import { PageLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Cell, RowHeader, Table, TableRow } from "@/components/ui/table";
import { DateTime } from "@/components/ui/time";
import { AccountStatus } from "@/features/accounts/account-status";
import { columns, MIN_WIDTH } from "@/features/accounts/account-table-skeleton";
import { type AccountView, isFiltered, viewHref } from "@/features/accounts/account-view";
import { nameOf, usernameOf } from "@/features/accounts/describe-account";
import type { AccountListItem, AccountPage } from "@/lib/api/accounts";

const AccountRow = ({ account }: { account: AccountListItem }) => (
  <TableRow>
    <RowHeader>
      <span className="flex flex-col items-start gap-0.5 wrap-anywhere">
        {/* Never fetched ahead: opening an account is logged under the moderator's name. */}
        <Link href={`/accounts/${account.id}`} prefetch={false} className="font-medium hover:underline">
          {nameOf(account)}
        </Link>
        <span className="text-[13px] leading-4.5 text-gray-900">{usernameOf(account)}</span>
      </span>
    </RowHeader>
    <Cell>
      <AccountStatus {...account} />
    </Cell>
    <Cell align="right">{account.eventCount.toLocaleString("en-US")}</Cell>
    <Cell align="right">{account.reportsReceivedCount.toLocaleString("en-US")}</Cell>
    <Cell muted>
      <DateTime at={account.createdAt} style="date" />
    </Cell>
  </TableRow>
);

const Empty = ({ view }: { view: AccountView }) => {
  if (view.page.number > 1) {
    return <EmptyState title="Nothing on This Page" description="The pages before it may still have accounts." />;
  }
  if (!isFiltered(view)) return <EmptyState title="No Accounts" description="Nobody has signed up yet." />;
  return (
    <EmptyState
      title="No Matching Accounts"
      description={
        view.search
          ? "Search for a part of a username, or a whole account ID. A deleted account isn’t found."
          : "No account has this status."
      }
    >
      <PageLink href="/accounts">Clear Filters</PageLink>
    </EmptyState>
  );
};

export const AccountTable = async ({ accounts, view }: { accounts: Promise<AccountPage>; view: AccountView }) => {
  const { items, nextCursor } = await accounts;

  return (
    <div className="flex flex-col gap-4">
      {items.length > 0 ? (
        <Table label="Accounts" columns={columns} minWidth={MIN_WIDTH}>
          {items.map((account) => (
            <AccountRow key={account.id} account={account} />
          ))}
        </Table>
      ) : (
        <Empty view={view} />
      )}
      <Pagination
        label="Account Pages"
        page={view.page}
        nextCursor={nextCursor}
        count={items.length}
        nouns={["account", "accounts"]}
        hrefOf={(page) => viewHref({ ...view, page })}
      />
    </div>
  );
};
