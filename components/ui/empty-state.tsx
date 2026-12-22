import type { ReactNode } from "react";

type EmptyStateProps = { title: string; description: string; children?: ReactNode };

/** In the place of a list or a table that has nothing to show. */
export const EmptyState = ({ title, description, children }: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-2 rounded-table px-6 py-12 text-center ring-1 ring-gray-200">
    <h2 className="text-base font-semibold">{title}</h2>
    <p className="max-w-[60ch] text-pretty text-gray-900">{description}</p>
    {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
  </div>
);
