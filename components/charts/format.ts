import { formatStorage } from "@/lib/storage";

/** What a number counts. A name and not a function, because a server page can't hand a function to a chart. */
export type ValueFormat = "count" | "decimal" | "percent" | "bytes" | "milliseconds" | "duration";

const number = (value: number, digits = 0) =>
  // Adding 0 turns -0 into 0, which would print as "-0".
  (value + 0).toLocaleString("en-US", { maximumFractionDigits: digits });

const byteUnits = ["B", "KB", "MB", "GB"];

/** 1,024 at a time and never above GB, as in lib/storage.ts. */
export const byteScale = (largest: number) => {
  const power = Math.max(
    0,
    byteUnits.findLastIndex((_, index) => 1024 ** index <= largest),
  );
  return { size: 1024 ** power, unit: byteUnits[power]! };
};

const formatBytes = (value: number) => {
  const { size, unit } = byteScale(value);
  // In MB below that: most galleries hold less than 1 GB, and "0.4 GB" says little about one.
  return unit === "GB" ? formatStorage(String(value), null) : `${number(Math.floor(value / size))} ${unit}`;
};

const formatByteTick = (value: number, largest: number) => {
  const { size, unit } = byteScale(largest);
  return value === 0 ? "0" : `${number(value / size, 1)} ${unit}`;
};

const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${number(seconds)}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return minutes % 60 ? `${hours}h ${minutes % 60}m` : `${hours}h`;
  return `${number(minutes / 60 / 24, 1)} days`;
};

/** In full, for a tooltip, a table or a label. */
export const formatValue = (value: number, format: ValueFormat = "count"): string => {
  switch (format) {
    case "count":
      return number(value);
    case "decimal":
      return number(value, 1);
    case "percent":
      return `${number(value * 100)}%`;
    case "bytes":
      return formatBytes(value);
    case "milliseconds":
      return `${number(value)} ms`;
    case "duration":
      return formatDuration(value);
  }
};

/** On an axis: every tick in the same unit, and short once the axis reaches 10,000. */
export const formatTick = (value: number, largest: number, format: ValueFormat = "count"): string => {
  // Below zero is a direction on the charts that go there, such as storage freed, and not a negative amount.
  const amount = Math.abs(value);
  if (format === "bytes") return formatByteTick(amount, largest);
  if (format === "count" && largest >= 10_000)
    return amount.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
  if (format === "milliseconds") return number(amount);
  // Half steps, such as 2.5, need their digit.
  if (format === "decimal") return number(amount, 2);
  return formatValue(amount, format);
};
