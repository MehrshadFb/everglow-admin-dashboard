"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, type Refusal } from "@/components/ui/confirm-dialog";
import { SelectField, TextField } from "@/components/ui/field";
import { Note } from "@/components/ui/note";
import { DateTime } from "@/components/ui/time";
import { holdReport, recordReferral, releaseReport } from "@/features/reports/actions";
import { endOfDay, type HoldReason, holdReasonLabels } from "@/features/reports/holds";
import { UNCERTAIN } from "@/features/reports/refusals";

type HoldActionsProps = {
  reportId: string;
  /** Which report, for the dialogs. */
  about: string;
  /** Null when it isn't held. */
  heldUntil: string | null;
  canRelease: boolean;
  /** What a release leaves, if anything. */
  keptUntil: string | null;
  isChildSafety: boolean;
  /** Releasing deletes our copy of a removed intimate image at once. */
  isCopyDeleted: boolean;
  /** What to type before that. */
  finalWord: string;
  days: { first: string; usual: string; last: string };
  reason: HoldReason;
  reference: string | null;
};

type Asking = "hold" | "release" | "authority";

type HoldDialogProps = HoldActionsProps & {
  onClose: () => void;
  /** Waits for the change, and says `done` on the page when it worked. */
  finish: (change: Promise<Refusal | null>, done: string) => Promise<Refusal | null>;
};

const text = (fields: FormData, name: string) => {
  const value = fields.get(name);
  return typeof value === "string" ? value : "";
};

/** "2026-12-21T19:40", the way a date and time field writes a moment in the reader's own time. */
const localMinute = (at: Date) =>
  new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, "yyyy-mm-ddThh:mm".length);

const HoldDialog = ({ about, heldUntil, days, reason, reportId, onClose, finish }: HoldDialogProps) => {
  const current = heldUntil?.slice(0, 10);
  const day = current && current >= days.first && current <= days.last ? current : days.usual;

  return (
    <ConfirmDialog
      title={heldUntil ? "Change Hold" : "Set Hold"}
      about={about}
      finalWord={null}
      action={heldUntil ? "Change Hold" : "Set Hold"}
      onClose={onClose}
      onConfirm={(fields) =>
        finish(
          holdReport({
            reportId,
            until: endOfDay(text(fields, "until")),
            reason: text(fields, "reason") as HoldReason,
          }),
          heldUntil ? "The hold is changed." : "The hold is set.",
        )
      }
    >
      <p>
        The report and its evidence are kept through this day, even after the report closes.
        {heldUntil && " This replaces the hold it has now, also when the new day is earlier."}
      </p>
      <TextField
        label="Hold Until"
        name="until"
        type="date"
        required
        min={days.first}
        max={days.last}
        defaultValue={day}
        hint="A preservation request by the police is usually for 90 days. 3 years is the most."
      />
      <SelectField
        label="Reason"
        name="reason"
        defaultValue={reason}
        options={Object.entries(holdReasonLabels).map(([value, label]) => ({ value, label }))}
      />
    </ConfirmDialog>
  );
};

const ReleaseDialog = (props: HoldDialogProps) => {
  const { reportId, about, keptUntil, isChildSafety, isCopyDeleted, finalWord, onClose, finish } = props;
  return (
    <ConfirmDialog
      title="Release Hold"
      about={about}
      finalWord={isCopyDeleted ? finalWord : null}
      action="Release Hold"
      variant="error"
      onClose={onClose}
      onConfirm={() =>
        finish(
          releaseReport({ reportId }),
          keptUntil ? "The hold now lasts only as long as the authority report needs it." : "The hold is released.",
        )
      }
    >
      {isChildSafety && (
        <Note tone="amber" title="Child Safety">
          These are held for a year so that an investigation can still get the evidence. Release it only if it turned
          out to be something else.
        </Note>
      )}
      {keptUntil ? (
        <p>
          It went to the authorities, so the report and its evidence stay held until{" "}
          <DateTime at={keptUntil} style="date" />, a year after that.
        </p>
      ) : (
        <p>
          The report and its evidence are then deleted a year after the report closes, or tonight if that has passed.
        </p>
      )}
      {isCopyDeleted && <p>Our own copy of the image is deleted at once.</p>}
    </ConfirmDialog>
  );
};

const AuthorityDialog = ({ reportId, about, reference, onClose, finish }: HoldDialogProps) => {
  // Opened by a click, so this is the browser's own clock and time zone.
  const [now] = useState(() => localMinute(new Date()));

  return (
    <ConfirmDialog
      title="Record Authority Report"
      about={about}
      finalWord={null}
      action="Record Report"
      onClose={onClose}
      onConfirm={(fields) =>
        finish(
          recordReferral({
            reportId,
            reference: text(fields, "reference"),
            submittedAt: new Date(text(fields, "submittedAt")).toISOString(),
          }),
          "The authority report is recorded.",
        )
      }
    >
      <p>
        This only writes it down: report it to the authorities yourself first. The report and its evidence are then held
        for at least a year from the day you did.
      </p>
      <TextField
        label="Report Number"
        name="reference"
        required
        maxLength={100}
        // At least one character that isn't a space.
        pattern=".*\S.*"
        title="The number they gave you"
        autoComplete="off"
        spellCheck={false}
        defaultValue={reference ?? ""}
        hint="From the CyberTipline, Cybertip.ca or the police. If there is more than one, write them all here: this replaces what was recorded before."
      />
      <TextField
        label="Reported On"
        name="submittedAt"
        type="datetime-local"
        required
        min="2020-01-02T00:00"
        max={now}
        defaultValue={now}
        hint="In your own time zone."
      />
    </ConfirmDialog>
  );
};

export const HoldActions = (props: HoldActionsProps) => {
  const [asking, setAsking] = useState<Asking | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The button that had the focus can be gone, such as Release Hold.
    if (done && !asking) result.current?.focus();
  }, [done, asking]);

  const ask = (next: Asking) => {
    setDone(null);
    setAsking(next);
  };

  const finish: HoldDialogProps["finish"] = async (change, message) => {
    // The browser can lose the answer on the way, after the change was made.
    const refusal = await change.catch(() => UNCERTAIN);
    if (!refusal) setDone(message);
    return refusal;
  };

  const dialog = { ...props, finish, onClose: () => setAsking(null) };

  return (
    <>
      {done && (
        <div ref={result} tabIndex={-1} className="outline-none">
          <Note tone="green" role="status">
            {done}
          </Note>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Button isWide onClick={() => ask("hold")}>
          {props.heldUntil ? "Change Hold" : "Set Hold"}
        </Button>
        {props.canRelease && (
          <Button isWide onClick={() => ask("release")}>
            Release Hold
          </Button>
        )}
        <Button isWide onClick={() => ask("authority")}>
          {props.reference ? "Change Authority Report" : "Record Authority Report"}
        </Button>
      </div>
      {asking === "hold" && <HoldDialog {...dialog} />}
      {asking === "release" && <ReleaseDialog {...dialog} />}
      {asking === "authority" && <AuthorityDialog {...dialog} />}
    </>
  );
};
