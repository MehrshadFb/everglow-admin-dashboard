import { type Column, TableSkeleton } from "@/components/ui/table";

export const MIN_WIDTH = "min-w-240";

export const columns: Column[] = [
  { label: "Action", width: "w-[31%]" },
  { label: "Moderator", width: "w-[17%]" },
  { label: "About", width: "w-[22%]" },
  { label: "ID", width: "w-[14%]" },
  { label: "Time", width: "w-[16%]", align: "right" },
];

export const AuditTableSkeleton = () => (
  <TableSkeleton label="Audit Log" columns={columns} minWidth={MIN_WIDTH} rowHeight="h-10" />
);
