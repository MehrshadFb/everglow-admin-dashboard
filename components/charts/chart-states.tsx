"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { RetryButton } from "@/components/ui/retry-button";
import { Loading, Skeleton } from "@/components/ui/skeleton";

/** In the place of a chart that has no numbers yet. Say when the first ones come. */
export const ChartEmpty = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-control bg-background-subtle px-6 py-12 text-center">
    <p className="font-medium">{title}</p>
    <p className="max-w-[52ch] text-pretty text-gray-900">{children}</p>
  </div>
);

/** Asks for the page's numbers again. What did load stays where it is. */
export const ReloadButton = () => {
  const router = useRouter();
  return <RetryButton retry={() => router.refresh()} />;
};

/** In the place of a chart whose numbers didn't arrive. The rest of the page stays. */
export const ChartError = () => (
  <div
    role="alert"
    className="flex flex-1 flex-col items-center justify-center gap-3 rounded-control bg-background-subtle px-6 py-10 text-center"
  >
    <div className="flex flex-col gap-1">
      <p className="font-medium">These Numbers Didn’t Load</p>
      <p className="max-w-[52ch] text-pretty text-gray-900">
        Everglow didn’t answer the way it should. Nothing is lost; try again in a moment.
      </p>
    </div>
    <ReloadButton />
  </div>
);

type ChartSkeletonProps = {
  label: string;
  /** The same as the chart's, so nothing moves when it comes. */
  height?: number;
  hasLegend?: boolean;
};

/** The shape of a chart while its numbers are on their way. */
export const ChartSkeleton = ({ label, height = 200, hasLegend = false }: ChartSkeletonProps) => (
  <Loading label={`Loading ${label}`}>
    <div className="flex flex-col gap-4">
      {hasLegend && (
        <span className="flex h-4.5 items-center">
          <Skeleton className="w-56 max-w-full" />
        </span>
      )}
      {/* The numbers of the axis on the left, and the labels underneath. */}
      <div className="pb-7 pl-12.5">
        <div className="rounded-control bg-gray-200 motion-safe:animate-pulse" style={{ height }} />
      </div>
    </div>
  </Loading>
);

type TextSkeletonProps = { lines?: number; /** The small text of a tile or a hint. */ isSmall?: boolean };

/** Lines of text that are on their way. It has no label, because the skeleton it belongs to says what is loading. */
export const TextSkeleton = ({ lines = 1, isSmall = false }: TextSkeletonProps) => (
  <span aria-hidden="true" className="block">
    {Array.from({ length: lines }, (_, line) => (
      <span key={line} className={`flex items-center ${isSmall ? "h-4.5" : "h-5"}`}>
        <Skeleton className={line === lines - 1 ? "w-3/5" : "w-full"} />
      </span>
    ))}
  </span>
);
