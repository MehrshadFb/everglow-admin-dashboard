import { Loading, Skeleton } from "@/components/ui/skeleton";

const ReportLoading = () => (
  <Loading label="Loading Report">
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="w-20" />
        <Skeleton className="h-7 w-64" />
        <Skeleton className="w-80 max-w-full" />
      </div>
      {["evidence", "details", "history"].map((card) => (
        <div key={card} className="flex flex-col gap-5 rounded-card p-6 shadow-card">
          <Skeleton className="w-32" />
          <Skeleton />
          <Skeleton className="w-2/3" />
        </div>
      ))}
    </div>
  </Loading>
);

export default ReportLoading;
