"use client";

import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Refusal } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";

export type LostAnswer = {
  /** What was asked for, as its button says it. */
  action: string;
  about: string;
  refusal: Refusal;
  /** The address of the page it was asked on. */
  page: string;
};

const LostAnswerContext = createContext<(answer: LostAnswer) => void>(() => {});

/** Says why something didn't happen, or may not have, when the dialog that asked for it is gone. */
export const useLostAnswer = () => useContext(LostAnswerContext);

const open = (page: string) => {
  // A full load, because what is shown now can be an error page, which a refresh doesn't take away.
  if (page === window.location.href) window.location.reload();
  else window.location.assign(page);
};

/**
 * Goes around every page, in the root layout, so that it outlives the page that asked. It is a dialog and not a toast,
 * because it has to stay until someone has read it.
 */
export const LostAnswerProvider = ({ children }: { children: ReactNode }) => {
  const [answers, setAnswers] = useState<(LostAnswer & { id: number })[]>([]);
  const told = useRef(0);
  const [answer] = answers;

  const tell = useCallback((next: LostAnswer) => {
    told.current += 1;
    const id = told.current;
    setAnswers((current) => [...current, { ...next, id }]);
  }, []);

  const close = () => setAnswers((current) => current.slice(1));

  return (
    <LostAnswerContext value={tell}>
      {children}
      {answer && (
        <Dialog
          key={answer.id}
          title={`What Became of “${answer.action}”`}
          about={answer.about}
          onClose={close}
          footer={
            <>
              <Button size="large" onClick={close}>
                Close
              </Button>
              {answer.refusal.next !== "stop" && (
                <Button size="large" variant="primary" onClick={() => open(answer.page)}>
                  {answer.page === window.location.href ? "Reload Page" : "Go Back to Page"}
                </Button>
              )}
            </>
          }
        >
          <p className="text-base text-pretty">{answer.refusal.message}</p>
        </Dialog>
      )}
    </LostAnswerContext>
  );
};
