import { TextSkeleton } from "@/components/charts/chart-states";
import { Loading, Skeleton } from "@/components/ui/skeleton";

const list = (count: number) => Array.from({ length: count }, (_, index) => index);

/** A BarList or StepBars on its way. Give it as many rows as there will be, so nothing moves when they come. */
export const BarsSkeleton = ({ label, rows }: { label: string; rows: number }) => (
  <Loading label={`Loading ${label}`}>
    <div className="flex flex-col gap-3">
      {list(rows).map((row) => (
        <span key={row} className="flex h-5 items-center gap-3">
          <Skeleton className="w-28 flex-none" />
          <Skeleton />
          <Skeleton className="w-10 flex-none" />
        </span>
      ))}
    </div>
  </Loading>
);

/** A SplitBar on its way. */
export const SplitBarSkeleton = ({ label, parts }: { label: string; parts: number }) => (
  <Loading label={`Loading ${label}`}>
    <div className="flex flex-col gap-4">
      <div className="h-2 rounded-full bg-gray-200 motion-safe:animate-pulse" />
      <div className="flex flex-col gap-2.5">
        {list(parts).map((part) => (
          <span key={part} className="flex h-5 items-center justify-between">
            <Skeleton className="w-24" />
            <Skeleton className="w-10" />
          </span>
        ))}
      </div>
    </div>
  </Loading>
);

/** A StatTile on its way. Its name is known, so it is there from the start. */
export const StatTileSkeleton = ({ label, lines = 2 }: { label: string; lines?: number }) => (
  <section className="flex min-w-0 flex-col gap-2 rounded-card bg-background p-5 shadow-card">
    <h2 className="text-gray-900">{label}</h2>
    <Loading label={`Loading ${label}`}>
      <div className="flex flex-col gap-2">
        <span className="flex h-10 items-center">
          <span className="h-8 w-28 rounded-control bg-gray-200 motion-safe:animate-pulse" />
        </span>
        <TextSkeleton lines={lines} isSmall />
      </div>
    </Loading>
  </section>
);
