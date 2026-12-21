import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireStaff } from "@/lib/auth/staff";

export const metadata: Metadata = { title: "Overview" };

const OverviewPage = async () => {
  await requireStaff();

  return (
    <>
      <PageHeader title="Overview" description="What needs a decision today, and how the app is doing." />
      <Card
        title="Nothing Here Yet"
        description="You’re signed in, but no part of the dashboard has been built so far. Each one shows up in the menu when it’s ready."
      />
    </>
  );
};

export default OverviewPage;
