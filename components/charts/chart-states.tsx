"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useTransition } from "react";
import { Button } from "@/components/ui/button";

/** In the place of a chart that has no numbers yet. Say when the first ones come. */
export const ChartEmpty = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-control bg-background-subtle px-6 py-12 text-center">
    <p className="font-medium">{title}</p>
    <p className="max-w-[52ch] text-pretty text-gray-900">{children}</p>
  </div>
);

/** In the place of a chart whose numbers didn't arrive. The rest of the page stays. */
export const ChartError = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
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
      <Button disabled={isPending} onClick={() => startTransition(() => router.refresh())}>
        Try Again
      </Button>
    </div>
  );
};

/** Holds the space while the numbers are on their way, so nothing jumps when they come. */
export const ChartSkeleton = ({ label, height = 208 }: { label: string; height?: number }) => (
  <div role="status">
    <span className="sr-only">Loading {label}</span>
    <div aria-hidden="true" className="rounded-control bg-gray-100 motion-safe:animate-pulse" style={{ height }} />
  </div>
);
