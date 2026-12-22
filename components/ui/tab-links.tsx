import Link from "next/link";

export type LinkChoice = { label: string; href: string; current: boolean };

type LinkChoicesProps = { /** Names the group for a screen reader. */ label: string; items: LinkChoice[] };

/** Views of one page. Links and not a tablist, because each has its own address and the back button works. */
export const TabLinks = ({ label, items }: LinkChoicesProps) => (
  <nav aria-label={label} className="border-b border-gray-400">
    <ul className="-mb-px flex flex-wrap gap-x-6">
      {items.map(({ label: name, href, current }) => (
        <li key={name}>
          <Link
            href={href}
            prefetch={false}
            aria-current={current ? "page" : undefined}
            className="flex h-10 items-center border-b-2 border-transparent font-medium text-gray-900 hover:text-gray-1000 aria-[current=page]:border-gray-1000 aria-[current=page]:text-gray-1000"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

/** Narrows what a view shows: one choice of a few, all in sight. */
export const FilterLinks = ({ label, items }: LinkChoicesProps) => (
  <nav aria-label={label} className="flex flex-wrap items-center gap-x-3 gap-y-2">
    <span aria-hidden="true" className="text-[13px] text-gray-900">
      {label}
    </span>
    <ul className="flex flex-wrap gap-2">
      {items.map(({ label: name, href, current }) => (
        <li key={name}>
          <Link
            href={href}
            prefetch={false}
            aria-current={current ? "true" : undefined}
            className="flex h-8 items-center rounded-control border border-gray-400 bg-background px-3 font-medium hover:bg-gray-100 aria-[current=true]:border-gray-1000 aria-[current=true]:bg-gray-200"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

/** Other ways to show the same things, such as a list or a board. */
export const SwitchLinks = ({ label, items }: LinkChoicesProps) => (
  <nav aria-label={label} className="rounded-control bg-gray-100 p-0.5">
    <ul className="flex gap-0.5">
      {items.map(({ label: name, href, current }) => (
        <li key={name}>
          <Link
            href={href}
            prefetch={false}
            aria-current={current ? "page" : undefined}
            className="flex h-7 items-center rounded-control px-3 font-medium text-gray-900 hover:text-gray-1000 aria-[current=page]:bg-background aria-[current=page]:text-gray-1000 aria-[current=page]:shadow-card"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
