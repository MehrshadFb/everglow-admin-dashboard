import type { ReactNode } from "react";
import { DateTime } from "@/components/ui/time";

export type TimelineEntry = {
  at: string;
  /** In place of the exact time, such as a day in another time zone. */
  when?: ReactNode;
  title: string;
  description?: ReactNode;
};

/** What happened, in order. */
export const Timeline = ({ entries }: { entries: TimelineEntry[] }) => (
  <ol className="flex flex-col gap-4">
    {entries.map(({ at, when, title, description }) => (
      <li key={title} className="flex flex-wrap gap-x-4 gap-y-0.5">
        <span className="w-38 flex-none text-[13px] text-gray-900 tabular-nums">{when ?? <DateTime at={at} />}</span>
        <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
          <span className="font-medium">{title}</span>
          {description && <span className="text-[13px] leading-4.5 text-pretty text-gray-900">{description}</span>}
        </div>
      </li>
    ))}
  </ol>
);
