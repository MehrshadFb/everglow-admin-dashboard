import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type EditButtonsProps = {
  isBusy: boolean;
  /** Whether cancelling would throw something away. */
  hasDraft: boolean;
  onCancel: () => void;
};

/** Under a form that edits something. Cancel asks first when there is something to lose. */
export const EditButtons = ({ isBusy, hasDraft, onCancel }: EditButtonsProps) => {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button onClick={() => (hasDraft ? setIsAsking(true) : onCancel())} disabled={isBusy}>
        Cancel
      </Button>
      <Button variant="primary" type="submit" isBusy={isBusy}>
        {isBusy ? "Saving…" : "Save Changes"}
      </Button>
      {isAsking && (
        <ConfirmDialog
          title="Discard Changes"
          action="Discard Changes"
          variant="error"
          onConfirm={async () => {
            onCancel();
            return null;
          }}
          onClose={() => setIsAsking(false)}
        >
          <p>What you changed here is deleted. This can’t be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
};
