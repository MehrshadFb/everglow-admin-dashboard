"use client";

import { useEffect, useRef, useState } from "react";
import type { Refusal } from "@/components/ui/confirm-dialog";
import { UNCERTAIN } from "@/features/changes/refusals";

/** Which dialog is open, and what to say once its change is made. For the buttons that belong together. */
export const useChange = <Asking>() => {
  const [asking, setAsking] = useState<Asking | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The button that had the focus can be gone, such as Suspend Account.
    if (done && !asking) result.current?.focus();
  }, [done, asking]);

  return {
    asking,
    /** For ChangeDone. */
    done,
    result,
    ask: (next: Asking) => {
      setDone(null);
      setAsking(() => next);
    },
    close: () => setAsking(null),
    /** Waits for the change, and says `message` on the page when it worked. For a dialog's onConfirm. */
    finish: async (change: Promise<Refusal | null>, message: string) => {
      // The browser can lose the answer on the way, after the change was made.
      const refusal = await change.catch(() => UNCERTAIN);
      if (!refusal) setDone(message);
      return refusal;
    },
  };
};
