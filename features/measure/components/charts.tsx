import { type ReactNode, Suspense } from "react";
import { ChartCard } from "@/components/charts/chart-card";
import { ChartEmpty, ChartError, ReloadButton, TextSkeleton } from "@/components/charts/chart-states";
import { ChartTable } from "@/components/charts/chart-table";
import { ColumnChart } from "@/components/charts/column-chart";
import type { ValueFormat } from "@/components/charts/format";
import { LineChart } from "@/components/charts/line-chart";
import { hasNumbers, type Point, type Series } from "@/components/charts/points";
import { LoadBoundary } from "@/components/ui/load-boundary";
import type { Period } from "@/features/measure/period";

/** What a card is called and what it answers. Known before its numbers are, so it stands there from the start. */
export type CardText = { title: string; question: string };

type LoadingCardProps = {
  title: string;
  /** How many lines the answer in words takes on a laptop. */
  lines?: number;
  /** How many lines the hints under the chart take, for a card that has them. */
  hintLines?: number;
  /** The shape of what is coming. */
  children: ReactNode;
};

/** A card in its real size, with the name it will have, while its numbers are on their way. */
export const LoadingCard = ({ title, lines = 1, hintLines = 0, children }: LoadingCardProps) => (
  <ChartCard
    title={title}
    description={<TextSkeleton lines={lines} />}
    howToRead={hintLines > 0 && <TextSkeleton lines={hintLines} isSmall />}
  >
    {children}
  </ChartCard>
);

export const FailedCard = ({ title, question }: CardText) => (
  <ChartCard title={title} description={question}>
    <ChartError />
  </ChartCard>
);

export const FailedTile = ({ label }: { label: string }) => (
  <section className="flex min-w-0 flex-col items-start gap-2 rounded-card bg-background p-5 shadow-card">
    <h2 className="text-gray-900">{label}</h2>
    <p className="flex-1 text-pretty">This number didn’t load.</p>
    <ReloadButton />
  </section>
);

type PartProps = {
  /** Null while the page itself is loading. Then only the skeleton shows, in the place it will have. */
  period: Period | null;
  /** For numbers that don't follow the period, so another one doesn't make them load again. */
  isFixed?: boolean;
  skeleton: ReactNode;
  children: (period: Period) => ReactNode;
};

/** One part of a screen that loads and fails by itself. */
export const Part = ({ period, isFixed = false, skeleton, children }: PartProps) =>
  period ? (
    // A new key for each period, so old numbers never stand under the new one while it loads. A card says by itself that
    // Everglow didn't answer; the boundary is for what nobody expected.
    <LoadBoundary key={isFixed ? "fixed" : period.days} what="This part">
      <Suspense fallback={skeleton}>{children(period)}</Suspense>
    </LoadBoundary>
  ) : (
    skeleton
  );

/** For numbers that are counted every night, before the first night. */
export const NothingCounted = () => (
  <ChartEmpty title="Nothing Counted Yet">
    Each day is counted just after midnight in Toronto, so the first one shows up the morning after.
  </ChartEmpty>
);

type TimeCardProps = CardText & {
  /** The answer in words. Shown in the place of the question once there are numbers. */
  answer: ReactNode;
  step: "Day" | "Week" | "Time";
  points: Point[];
  series: Series[];
  format?: ValueFormat;
  height?: number;
  howToRead?: ReactNode;
  whatToDo?: ReactNode;
};

/** A chart over time with its table, or a word on why there is nothing in it yet. */
const timeCard = (
  Chart: typeof ColumnChart | typeof LineChart,
  { title, question, answer, step, points, series, format, height, howToRead, whatToDo }: TimeCardProps,
) => {
  if (!hasNumbers(points, series)) {
    return (
      <ChartCard title={title} description={question}>
        <NothingCounted />
      </ChartCard>
    );
  }

  return (
    <ChartCard
      title={title}
      description={answer}
      howToRead={howToRead}
      whatToDo={whatToDo}
      table={<ChartTable label={title} step={step} points={points} series={series} format={format} />}
    >
      <Chart label={title} points={points} series={series} format={format} height={height} />
    </ChartCard>
  );
};

/** How much happened in each day or week. */
export const ColumnCard = (props: TimeCardProps) => timeCard(ColumnChart, props);

/** How something stood at the end of each day, or a rate. */
export const LineCard = (props: TimeCardProps) => timeCard(LineChart, props);
