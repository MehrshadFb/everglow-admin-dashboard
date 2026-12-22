import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PageStatus } from "@/components/ui/pagination";
import { type ListPage, writePage } from "@/lib/list-page";

export const accountEventsHref = (accountId: string, page: ListPage) => {
  const params = new URLSearchParams();
  writePage(params, page);
  return `/accounts/${accountId}/events${params.size ? `?${params}` : ""}`;
};

type AccountEventsFrameProps = { accountId: string; page: ListPage; children: ReactNode };

/** Everything on the page that the address alone decides, so that it is there before the events are. */
export const AccountEventsFrame = ({ accountId, page, children }: AccountEventsFrameProps) => (
  <>
    <PageHeader
      back={{ href: `/accounts/${accountId}`, label: "Account" }}
      title="Events of This Account"
      description="All events they are in, closed ones too, the last joined first."
    />
    <PageStatus page={page} />
    {children}
  </>
);
