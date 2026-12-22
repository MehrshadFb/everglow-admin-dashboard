"use client";

import { createContext, type ReactNode, useContext, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { DoneStatus } from "@/components/ui/done-status";

type Say = (
  /** Null when something new is on its way, so that the last one isn't taken for it. */
  what: string | null,
  options?: { /** Someone is still typing, so the focus stays there. */ isTyping?: boolean },
) => void;

const SayDone = createContext<Say>(() => {});

/** Says at the top of the card what was done to a comment, also when the comment itself went away with it. */
export const useSayDone = () => useContext(SayDone);

export const CommentsCard = ({ children }: { children: ReactNode }) => {
  const [done, setDone] = useState<string | null>(null);
  const card = useRef<HTMLDivElement>(null);

  const say: Say = (what, { isTyping = false } = {}) => {
    setDone(what);
    if (isTyping || what === null) return;
    // The button that did it may be gone, and the focus would start again at the top of the page.
    card.current?.focus({ preventScroll: true });
  };

  return (
    <div id="comments" ref={card} tabIndex={-1} className="scroll-mt-6 rounded-card outline-none">
      <Card title="Comments" action={<DoneStatus>{done}</DoneStatus>}>
        <SayDone value={say}>{children}</SayDone>
      </Card>
    </div>
  );
};
