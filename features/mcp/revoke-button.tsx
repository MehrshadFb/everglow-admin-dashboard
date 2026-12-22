"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { stopAgent } from "@/features/work/actions";
import { useSayDone } from "@/features/work/done-card";
import { UNCERTAIN } from "@/features/work/refusals";

type RevokeButtonProps = { id: string; /** "Claude on Laptop, for Sam Reyes". */ name: string };

export const RevokeButton = ({ id, name }: RevokeButtonProps) => {
  const [isAsking, setIsAsking] = useState(false);
  const sayDone = useSayDone();

  const revoke = async () => {
    sayDone(null);
    const { refusal } = await stopAgent(id).catch(() => ({ refusal: UNCERTAIN }));
    if (refusal) return refusal;
    sayDone("Agent revoked");
    return null;
  };

  return (
    <>
      <Button aria-label={`Revoke ${name}`} onClick={() => setIsAsking(true)}>
        Revoke
      </Button>
      {isAsking && (
        <ConfirmDialog
          title="Revoke Agent"
          about={name}
          // A new key brings the agent back, and in a hurry nobody should have to type.
          finalWord={null}
          action="Revoke Agent"
          variant="error"
          onConfirm={revoke}
          onClose={() => setIsAsking(false)}
        >
          <p>
            It stops at once, and its key never works again. What it changed stays. To use it again, connect it with a
            new key.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
};
