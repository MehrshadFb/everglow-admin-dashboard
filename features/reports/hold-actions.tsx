"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, type Refusal } from "@/components/ui/confirm-dialog";
import { SelectField, TextField } from "@/components/ui/field";
import { Note } from "@/components/ui/note";
import { EndTime } from "@/components/ui/time";
import { ChangeGroup } from "@/features/changes/change-group";
import { useChange } from "@/features/changes/use-change";
import { holdReport, recordReferral, releaseReport } from "@/features/reports/actions";
import { type HoldReason, holdDays, holdReasonLabels } from "@/features/reports/holds";
import { dayOf, endOfDay } from "@/lib/time";

type HoldActionsProps = {
  reportId: string;
  /** Which report, for the dialogs. */
  about: string;
  /** What the report is on, inside a sentence. */
  target: string;
  /** Null when it isn't held. */
  heldUntil: string | null;
  /** Whether a new hold may take the place of the one it has. */
  canChange: boolean;
  canRelease: boolean;
  /** What a release leaves, if anything. */
  keptUntil: string | null;
  isChildSafety: boolean;
  /** Releasing deletes our copy of a removed intimate image at once. */
  isCopyDeleted: boolean;
  /** What to type before that. */
  finalWord: string;
  /** The server's time. */
  now: number;
  reason: HoldReason;
  reference: string | null;
};

type Asking = "hold" | "release" | "authority";

type HoldDialogProps = HoldActionsProps & {
  onClose: () => void;
  /** Waits for the change, and says `message` in a toast when it worked. */
  finish: (change: Promise<Refusal | null>, message: string) => Promise<Refusal | null>;
};

const text = (fields: FormData, name: string) => {
  const value = fields.get(name);
  return typeof value === "string" ? value : "";
};

/** "2026-12-21T19:40", the way a date and time field writes a moment in the reader's own time. */
const localMinute = (at: Date) =>
  new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, "yyyy-mm-ddThh:mm".length);

const HoldDialog = ({ about, target, heldUntil, now, reason, reportId, onClose, finish }: HoldDialogProps) => {
  // Opened by a click, so these are days in the moderator's own time zone, as the page shows them.
  const days = holdDays(now);
  const current = heldUntil && dayOf(Date.parse(heldUntil));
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
            until: new Date(endOfDay(text(fields, "until"))).toISOString(),
            reason: text(fields, "reason") as HoldReason,
          }),
          heldUntil ? `The hold for the report on ${target} is changed.` : `The report on ${target} is held.`,
        )
      }
    >
      <p>
        The report and its evidence are kept until the end of this day in your time zone, even after the report closes.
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
  const { reportId, about, target, keptUntil, isChildSafety, isCopyDeleted, finalWord, onClose, finish } = props;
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
          keptUntil
            ? `The report on ${target} is now held only as long as the authority report needs it.`
            : `The report on ${target} is no longer held.`,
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
          It went to the authorities, so the report and its evidence stay held until <EndTime at={keptUntil} />, a year
          after that.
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

const AuthorityDialog = ({ reportId, about, target, reference, onClose, finish }: HoldDialogProps) => {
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
          `The authority report about ${target} is recorded.`,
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
  const { asking, place, ask, close, finish } = useChange<Asking>();
  const dialog = { ...props, finish, onClose: close };

  return (
    <>
      <ChangeGroup label="Hold" place={place} className="flex flex-col gap-2">
        {props.canChange && (
          <Button isWide onClick={() => ask("hold")}>
            {props.heldUntil ? "Change Hold" : "Set Hold"}
          </Button>
        )}
        {props.canRelease && (
          <Button isWide onClick={() => ask("release")}>
            Release Hold
          </Button>
        )}
        <Button isWide onClick={() => ask("authority")}>
          {props.reference ? "Change Authority Report" : "Record Authority Report"}
        </Button>
      </ChangeGroup>
      {asking === "hold" && <HoldDialog {...dialog} />}
      {asking === "release" && <ReleaseDialog {...dialog} />}
      {asking === "authority" && <AuthorityDialog {...dialog} />}
    </>
  );
};
