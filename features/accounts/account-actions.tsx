"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { liftSuspension, suspendAccount } from "@/features/accounts/actions";
import { ChangeDone } from "@/features/changes/change-done";
import { useChange } from "@/features/changes/use-change";

type AccountActionsProps = {
  userId: string;
  isSuspended: boolean;
  /** Whose account, for the dialogs. */
  person: string;
  /** What each dialog says will happen, a paragraph each. */
  suspension: string[];
  lifting: string[];
  /** The badge the buttons stand next to. */
  children?: ReactNode;
};

/** Both in one, because the page changes under the dialog as soon as the account does. */
export const AccountActions = ({ userId, isSuspended, person, suspension, lifting, children }: AccountActionsProps) => {
  const { asking, done, result, ask, close, finish } = useChange<"suspend" | "lift">();

  return (
    <>
      <ChangeDone done={done} result={result} />
      {children}
      {isSuspended ? (
        <Button onClick={() => ask("lift")}>Lift Suspension</Button>
      ) : (
        <Button variant="error" onClick={() => ask("suspend")}>
          Suspend Account
        </Button>
      )}
      {asking === "suspend" && (
        <ConfirmDialog
          title="Suspend Account"
          about={person}
          finalWord={null}
          action="Suspend Account"
          variant="error"
          onConfirm={() => finish(suspendAccount({ userId }), "The account is suspended.")}
          onClose={close}
        >
          {suspension.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </ConfirmDialog>
      )}
      {asking === "lift" && (
        <ConfirmDialog
          title="Lift Suspension"
          about={person}
          finalWord={null}
          action="Lift Suspension"
          onConfirm={() => finish(liftSuspension({ userId }), "The suspension is lifted.")}
          onClose={close}
        >
          {lifting.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </ConfirmDialog>
      )}
    </>
  );
};
