import type { ReactNode } from "react";
import { Loading, Skeleton } from "@/components/ui/skeleton";

export type Column = {
  label: string;
  /** Its share of the width, such as "w-[27%]". */
  width: string;
  /** Numbers and times that are compared line up on the right. */
  align?: "right";
};

const alignment = ({ align }: Pick<Column, "align">) => (align === "right" ? "text-right" : "text-left");

const cell = "border-b border-gray-200 p-3 align-middle font-normal group-last/row:border-b-0";

type TableProps = {
  /** Names the table for a screen reader. */
  label: string;
  columns: Column[];
  /** The narrowest it gets before it scrolls sideways, such as "min-w-235". */
  minWidth: string;
  children: ReactNode;
};

/** Rows are TableRow, each with one RowHeader and then Cells, in the order of the columns. */
export const Table = ({ label, columns, minWidth, children }: TableProps) => (
  // Focusable, so the arrow keys can scroll it when it is wider than the screen.
  <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-table ring-1 ring-gray-200">
    <table className={`w-full border-separate border-spacing-0 ${minWidth}`}>
      <thead>
        <tr>
          {columns.map(({ label: name, width, align }) => (
            <th
              key={name}
              scope="col"
              className={`border-b border-gray-200 bg-background-subtle px-3 py-2.5 text-[13px] font-medium text-gray-900 ${width} ${alignment({ align })}`}
            >
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

export const TableRow = ({ children }: { children: ReactNode }) => <tr className="group/row">{children}</tr>;

/** What the row is about. A screen reader says it with every cell of the row. */
export const RowHeader = ({ children }: { children: ReactNode }) => (
  <th scope="row" className={`${cell} text-left`}>
    {children}
  </th>
);

export const Cell = ({ muted, align, children }: { muted?: boolean; children: ReactNode } & Pick<Column, "align">) => (
  <td className={`${cell} ${alignment({ align })} ${muted ? "text-gray-900" : ""}`}>{children}</td>
);

/** The same table before its rows arrive. */
export const TableSkeleton = ({
  label,
  columns,
  minWidth,
  rows = 5,
}: Omit<TableProps, "children"> & { rows?: number }) => (
  <Loading label={`Loading ${label}`}>
    <div className="overflow-hidden rounded-table ring-1 ring-gray-200">
      <table className={`w-full border-separate border-spacing-0 ${minWidth}`}>
        <thead>
          <tr>
            {columns.map(({ label: name, width }) => (
              <th key={name} className={`border-b border-gray-200 bg-background-subtle p-3 ${width}`}>
                <Skeleton className="w-20" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row} className="group/row">
              {columns.map(({ label: name }) => (
                <td key={name} className={cell}>
                  <span className="flex h-12 items-center">
                    <Skeleton className="w-3/4" />
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </Loading>
);
