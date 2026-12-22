"use client";

import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

type DialogProps = {
  title: string;
  children: ReactNode;
  /** The buttons: Cancel first, so that it has the focus, and the action last. */
  footer: ReactNode;
  /** Escape was pressed, or the browser closed it. */
  onClose: () => void;
  /** Something is on its way that closing wouldn't stop, so Escape does nothing. */
  isBusy?: boolean;
};

/**
 * Asks something before going on, over the page. Open while it is rendered. The browser's own dialog keeps the focus
 * inside, makes the page behind it inert and gives the focus back at the end.
 */
export const Dialog = ({ title, children, footer, onClose, isBusy = false }: DialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // A layout effect, because it has to close before it leaves the page, or the focus would be lost.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      // Browsers let a second Escape through whatever the page says. This also arrives late, when React has already
      // opened it again, as it does once in development.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto w-[calc(100%-3rem)] max-w-120 overflow-hidden rounded-card bg-background p-0 text-gray-1000 shadow-dialog backdrop:bg-overlay"
    >
      <div className="flex max-h-[calc(100dvh-10rem)] flex-col gap-3 overflow-y-auto p-6">
        <h2 id={titleId} className="text-xl leading-6.5 font-semibold tracking-[-0.02em]">
          {title}
        </h2>
        {children}
      </div>
      <div className="flex flex-wrap justify-between gap-3 border-t border-gray-400 bg-background-subtle px-6 py-4">
        {footer}
      </div>
    </dialog>
  );
};
