import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description: string;
  /** Buttons for the whole page, at the end of the row. */
  actions?: ReactNode;
};

export const PageHeader = ({ title, description, actions }: PageHeaderProps) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-1.5">
      <h1 className="text-2xl font-semibold tracking-[-0.04em]">{title}</h1>
      <p className="max-w-[68ch] text-pretty text-gray-900">{description}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);
