"use client";

import { type MouseEvent, type ReactNode, useId } from "react";

type PopoverProps = {
  /** What the button says. */
  label: ReactNode;
  /** What a screen reader says instead, when the button is only an icon or needs more words. */
  accessibleName?: string;
  /** The button's own look. */
  buttonClassName: string;
  /** Choosing a link or a button in here closes it. */
  children: ReactNode;
};

const closeOnChoice = ({ target, currentTarget }: MouseEvent<HTMLElement>) => {
  if (target instanceof Element && target.closest("a, button")) currentTarget.hidePopover();
};

/**
 * A button that opens a small panel next to it. The browser's own popover closes it on Escape or a press elsewhere,
 * gives the focus back and draws it above everything, so a table or a column that scrolls can't cut it off. A browser
 * that can't place it beside the button shows it in the middle of the screen.
 */
export const Popover = ({ label, accessibleName, buttonClassName, children }: PopoverProps) => {
  const id = useId();

  return (
    <>
      <button type="button" popoverTarget={id} aria-label={accessibleName} className={buttonClassName}>
        {label}
      </button>
      <div
        id={id}
        popover="auto"
        onClick={closeOnChoice}
        className="max-h-80 max-w-72 min-w-48 overflow-y-auto rounded-card bg-background p-1.5 text-sm text-gray-1000 shadow-dialog [position-try-fallbacks:flip-inline,flip-block,flip-block_flip-inline] supports-[position-area:bottom]:m-0 supports-[position-area:bottom]:my-1 supports-[position-area:bottom]:[position-area:bottom_span-right]"
      >
        {children}
      </div>
    </>
  );
};
