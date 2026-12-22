"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { DraftKept } from "@/components/ui/draft-kept";
import { MessageCard } from "@/components/ui/message-card";
import { LOGOUT_PATH } from "@/lib/auth/paths";

/** Shown when a page can't be built, most often because the API is down or slow. */
const ErrorPage = ({ retry }: { retry: () => void }) => (
  <MessageCard
    title="This Page Didn’t Load"
    description="Everglow didn’t answer the way it should. Try again in a moment."
  >
    <DraftKept />
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" size="large" onClick={() => retry()}>
        Try Again
      </Button>
      <ButtonLink size="large" href={LOGOUT_PATH}>
        Sign Out
      </ButtonLink>
    </div>
  </MessageCard>
);

export default ErrorPage;
