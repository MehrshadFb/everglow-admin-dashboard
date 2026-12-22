import type { ReactNode } from "react";

type Detail = { label: string; value: ReactNode };

/** Facts about one thing, each with its name above it. As many side by side as fit. */
export const DetailsList = ({ details }: { details: Detail[] }) => (
  <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-5">
    {details.map(({ label, value }) => (
      <div key={label} className="flex min-w-0 flex-col gap-1">
        <dt className="text-[13px] leading-4.5 text-gray-900">{label}</dt>
        <dd className="wrap-anywhere">{value}</dd>
      </div>
    ))}
  </dl>
);
