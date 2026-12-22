import type { RefObject } from "react";
import { Note } from "@/components/ui/note";

/** Says that a change was made, and has the focus after it. */
export const ChangeDone = ({ done, result }: { done: string | null; result: RefObject<HTMLDivElement | null> }) =>
  done && (
    <div ref={result} tabIndex={-1} className="outline-none">
      <Note tone="green" role="status">
        {done}
      </Note>
    </div>
  );
