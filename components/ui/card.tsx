import type { ReactNode } from "react";

type CardProps = { title: string; description?: string; children?: ReactNode };

export const Card = ({ title, description, children }: CardProps) => (
  <section className="flex min-w-0 flex-col gap-5 rounded-card bg-background p-6 shadow-card">
    <div className="flex flex-col gap-1">
      <h2 className="text-base font-semibold tracking-[-0.02em]">{title}</h2>
      {description && <p className="text-pretty text-gray-900">{description}</p>}
    </div>
    {children}
  </section>
);
