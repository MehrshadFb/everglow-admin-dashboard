"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { liftSuspension, suspendAccount } from "@/features/accounts/actions";
import { ChangeGroup } from "@/features/changes/change-group";
import { Consequences } from "@/features/changes/consequences";
import { useChange } from "@/features/changes/use-change";

type AccountActionsProps = {
  userId: string;
  isSuspended: boolean;
  /** Whose account, for the dialogs. */
  person: string;
  /** The same in short, to start a sentence. */
  name: string;
  /** What each dialog says will happen, a paragraph each. */
  suspension: string[];
  lifting: string[];
  /** The badge the buttons stand next to. */
  children?: ReactNode;
};

/** Both in one, because the page changes under the dialog as soon as the account does. */
export const AccountActions = ({
  userId,
  isSuspended,
  person,
  name,
  suspension,
  lifting,
  children,
}: AccountActionsProps) => {
  const { asking, place, ask, close, finish } = useChange<"suspend" | "lift">();

  return (
    <ChangeGroup label="Account Status" place={place} className="flex flex-wrap items-center gap-2">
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
          onConfirm={() => finish(suspendAccount({ userId }), `${name} is suspended.`)}
          onClose={close}
        >
          <Consequences texts={suspension} />
        </ConfirmDialog>
      )}
      {asking === "lift" && (
        <ConfirmDialog
          title="Lift Suspension"
          about={person}
          finalWord={null}
          action="Lift Suspension"
          onConfirm={() => finish(liftSuspension({ userId }), `${name} is no longer suspended.`)}
          onClose={close}
        >
          <Consequences texts={lifting} />
        </ConfirmDialog>
      )}
    </ChangeGroup>
  );
};
