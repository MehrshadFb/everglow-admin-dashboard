"use client";

import { createContext, type ReactNode, useContext, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { DoneStatus } from "@/components/ui/done-status";

type Say = (
  what: string,
  options?: { /** Someone is still typing, so the focus stays there. */ isTyping?: boolean },
) => void;

const SayDone = createContext<Say>(() => {});

/** Says at the top of the card what was done, also when what it was done to went away with it. */
export const useSayDone = () => useContext(SayDone);

type DoneCardProps = {
  /** Where a link to this card leads. */ id: string;
  title: string;
  description?: string;
  children: ReactNode;
};

export const DoneCard = ({ id, title, description, children }: DoneCardProps) => {
  const [done, setDone] = useState<string | null>(null);
  const card = useRef<HTMLDivElement>(null);

  const say: Say = (what, { isTyping = false } = {}) => {
    setDone(what);
    if (isTyping) return;
    // The button that did it may be gone, and the focus would start again at the top of the page.
    card.current?.focus({ preventScroll: true });
  };

  return (
    <div id={id} ref={card} tabIndex={-1} className="scroll-mt-6 rounded-card outline-none">
      <Card title={title} description={description} action={<DoneStatus>{done}</DoneStatus>}>
        <SayDone value={say}>{children}</SayDone>
      </Card>
    </div>
  );
};
