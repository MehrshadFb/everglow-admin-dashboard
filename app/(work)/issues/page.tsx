import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { TrackerDown } from "@/features/work/tracker-down";
import { requireWork } from "@/features/work/work-access";

export const metadata: Metadata = { title: "Issues" };

const IssuesPage = async () => {
  const work = await requireWork();
  if (work.status === "down") return <TrackerDown reason={work.reason} path="/issues" />;

  return (
    <>
      <PageHeader title="Issues" description="Everything the team is working on." />
      <Card title="Nothing Here Yet" description="You can use the issue tracker. Its list of issues comes next." />
    </>
  );
};

export default IssuesPage;
