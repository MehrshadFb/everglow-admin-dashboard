import { type ReactNode, Suspense } from "react";
import { LoadedAtSkeleton } from "@/components/ui/loaded-at";
import { PageHeader } from "@/components/ui/page-header";
import { PeriodSelect } from "@/features/measure/components/period-select";
import type { Period } from "@/features/measure/period";

type ScreenHeaderProps = {
  title: string;
  description: string;
  /** Null while the page itself is loading. */
  period: Period | null;
  /** How new the numbers are. */
  freshness: (period: Period) => ReactNode;
  /** More buttons, after the period. */
  children?: ReactNode;
};

/** The top of a page with numbers. It is there at once, and the numbers follow. */
export const ScreenHeader = ({ title, description, period, freshness, children }: ScreenHeaderProps) => (
  <>
    <PageHeader
      title={title}
      description={description}
      actions={
        <>
          <PeriodSelect />
          {children}
        </>
      }
    />
    {/* In a row of its own: how long it is depends on the numbers, and it must not push the title around. */}
    {period ? (
      <Suspense key={period.days} fallback={<LoadedAtSkeleton />}>
        {freshness(period)}
      </Suspense>
    ) : (
      <LoadedAtSkeleton />
    )}
  </>
);
