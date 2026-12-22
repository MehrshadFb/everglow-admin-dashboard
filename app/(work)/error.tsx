"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** A tracker page that can't be shown, because the tracker or the Everglow API stopped answering. The sidebar stays. */
const WorkErrorPage = ({ retry }: { retry: () => void }) => (
  <EmptyState
    heading="h1"
    title="This Page Didn’t Load"
    description="The issue tracker didn’t answer the way it should. Nothing was changed. Try again in a moment."
  >
    <Button variant="primary" onClick={() => retry()}>
      Try Again
    </Button>
  </EmptyState>
);

export default WorkErrorPage;
