"use client";

import { catchError } from "next/error";
import { Note } from "@/components/ui/note";
import { RetryButton } from "@/components/ui/retry-button";
import { describeLoadError } from "@/lib/api/too-many-requests";

type LoadBoundaryProps = { /** What is missing when it fails, to start a sentence: "The reports". */ what: string };

/**
 * Around one part of a page that loads by itself. When that part fails, only it says so and the rest stays usable. It
 * goes around the part's Suspense, and needs a new key when the address asks for something else.
 */
export const LoadBoundary = catchError<LoadBoundaryProps>(({ what }, { error, retry }) => (
  <Note tone="amber" role="alert" action={<RetryButton retry={retry} />}>
    {what} didn’t load. {describeLoadError(error, "Everglow didn’t answer the way it should.")}
  </Note>
));
