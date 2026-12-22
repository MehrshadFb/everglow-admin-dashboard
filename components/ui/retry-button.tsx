"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";

type RetryButtonProps = { /** From the error boundary. */ retry: () => void; variant?: "primary" | "secondary" };

/** Loads what failed again. */
export const RetryButton = ({ retry, variant }: RetryButtonProps) => {
  const [isPending, startTransition] = useTransition();

  return (
    <Button variant={variant} isBusy={isPending} onClick={() => startTransition(retry)}>
      {isPending ? "Trying…" : "Try Again"}
    </Button>
  );
};
