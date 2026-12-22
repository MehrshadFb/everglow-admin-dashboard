"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

type CopyIdProps = { id: string; /** What it is the ID of, such as "Report". */ of: string };

/** An ID nobody reads but people pass on: shortened, with a button that copies all of it. */
export const CopyId = ({ id, of }: CopyIdProps) => {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  return (
    <span className="inline-flex max-w-full items-center gap-1">
      {/* When it can't be copied, show all of it, to select by hand. */}
      <span title={id} className="font-mono text-[13px] wrap-anywhere">
        {result === "failed" ? id : `${id.slice(0, 4)}…${id.slice(-4)}`}
      </span>
      <button
        type="button"
        aria-label={`Copy ${of} ID`}
        onClick={copy}
        className="-my-1 flex size-7 flex-none cursor-pointer items-center justify-center rounded-control text-gray-900 hover:bg-gray-100 hover:text-gray-1000"
      >
        <Icon name={result === "copied" ? "check" : "copy"} />
      </button>
      <span role="status" className="sr-only">
        {result === "copied" && "Copied"}
        {result === "failed" && "It couldn’t be copied. Select it instead."}
      </span>
    </span>
  );
};
