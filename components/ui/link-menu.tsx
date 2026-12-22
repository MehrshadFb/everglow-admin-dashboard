"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Popover } from "@/components/ui/popover";
import type { LinkChoice } from "@/components/ui/tab-links";

type LinkMenuProps = {
  /** What is being chosen, such as "Assignee". Screen readers only. */
  label: string;
  /** What is chosen now. */
  value: string;
  items: LinkChoice[];
  /** Whether the choice leaves something out. It then stands out, like a chosen FilterLinks. */
  isNarrowing?: boolean;
};

/** FilterLinks for a list too long to have in sight. Each choice is a link, so the view stays in the address. */
export const LinkMenu = ({ label, value, items, isNarrowing = false }: LinkMenuProps) => (
  <Popover
    accessibleName={`${label}: ${value}`}
    buttonClassName={`flex h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-control border px-3 hover:bg-gray-100 ${isNarrowing ? "border-gray-1000 bg-gray-200" : "border-gray-400 bg-background"}`}
    label={
      <>
        <span className="truncate">{value}</span>
        <Icon name="chevron" />
      </>
    }
  >
    <nav aria-label={label}>
      <ul className="flex flex-col">
        {items.map(({ label: name, href, current }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              aria-current={current ? "true" : undefined}
              className="flex min-h-9 items-center justify-between gap-3 rounded-control px-2.5 py-1.5 -outline-offset-2 hover:bg-gray-100 aria-[current=true]:font-medium"
            >
              <span className="min-w-0 wrap-anywhere">{name}</span>
              {current && <Icon name="check" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  </Popover>
);
