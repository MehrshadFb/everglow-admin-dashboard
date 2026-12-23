import { describeSubject, isModeratorsOnly, nameTarget } from "@/features/reports/describe-report";
import { isHeld } from "@/features/reports/holds";
import type { Report } from "@/lib/api/reports";
import { confirmWord } from "@/lib/confirm-word";
import { formatCount } from "@/lib/format-count";

export type Verdict = {
  value: "REMOVE_PHOTO" | "REMOVE_MEMBER" | "SUSPEND_EVENT" | "DISMISS";
  /** Verb + Noun: the choice, the button and the dialog's title. */
  label: string;
  description: string;
  /** What the dialog says will happen, a paragraph each. */
  consequences: string[];
  /** What to say once it is done. */
  done: string;
  /** Set when it can't be undone: what to type first. */
  finalWord: string | null;
  /** What to read before anything else. */
  warning?: { title: string; text: string };
  /** Set when the verdict also decides about the member's other photos: what is chosen, and what to type to delete them. */
  otherPhotos?: { initial: "KEEP" | "DELETE"; finalWord: string };
  /** For a dismissal: how many photos the page said go with it, null when it couldn't. */
  photosDeletedIfDismissed?: number | null;
};

type Decided = Pick<
  Report,
  | "targetType"
  | "photoId"
  | "eventId"
  | "eventTitle"
  | "reason"
  | "reportedUserId"
  | "evidence"
  | "escalationReasons"
  | "authorityReportedAt"
  | "holdUntil"
  | "photosDeletedIfDismissed"
>;

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const NOT_TOLD_WHY = "is told, but not why.";

/** Whoever added the photo or is a member, or else the event. */
const wordFor = ({ targetType, evidence, eventTitle }: Decided, action: string) =>
  confirmWord((targetType !== "EVENT" && evidence?.subjectUsername) || eventTitle, action);

const removePhoto = (report: Decided, now: number): Verdict => {
  const { targetType, photoId, eventTitle, reason } = report;
  const thing = targetType === "EVENT" ? "cover" : "photo";
  const label = `Remove ${capitalized(thing)}`;
  const isKept = isHeld(report, now);
  const finalWord = wordFor(report, label);
  const done =
    targetType === "EVENT"
      ? `The cover of “${eventTitle}” is removed.`
      : `${capitalized(nameTarget(report))} is removed.`;

  if (reason === "NON_CONSENSUAL_INTIMATE_IMAGE") {
    return {
      value: "REMOVE_PHOTO",
      label,
      description: `Takes it out of the event, with every identical photo elsewhere. ${
        isKept ? "Our own copy stays while it is held" : "Our own copy is deleted too"
      }, and the same file can’t be uploaded again.`,
      consequences: [
        `The ${thing} and every identical photo in other events are deleted for everyone. Only a fingerprint is kept${
          isKept ? ", and our own copy until the hold ends," : ""
        } to refuse the file next time.`,
      ],
      done,
      finalWord,
    };
  }
  if (!photoId) {
    return {
      value: "REMOVE_PHOTO",
      label: "Uphold Report",
      description: "The photo is already deleted. This closes the report as upheld.",
      consequences: ["Every open report on this photo closes as upheld. The photo itself is already deleted."],
      done: `The report on ${nameTarget(report)} is upheld.`,
      finalWord: null,
    };
  }
  if (reason === "CHILD_SAFETY") {
    return {
      value: "REMOVE_PHOTO",
      label,
      description: "Takes it out of the event, with every identical photo elsewhere. Our own copy stays as evidence.",
      consequences: [
        "The photo and every identical photo in other events are deleted for everyone. Our own copy stays as evidence, and the same file can’t be uploaded again.",
        "Whoever added it stays in the event.",
      ],
      done,
      finalWord,
    };
  }
  return {
    value: "REMOVE_PHOTO",
    label,
    description: "Takes it out of the event. Our own copy stays as evidence for a year.",
    consequences: [`The photo is deleted from “${eventTitle}” for everyone. Whoever added it ${NOT_TOLD_WHY}`],
    done,
    finalWord,
  };
};

const removeMember = (report: Decided): Verdict => {
  const { targetType, photoId, eventTitle, reason, escalationReasons } = report;
  const subject = describeSubject(report);
  const isPhoto = targetType === "PHOTO" && photoId !== null;
  const label = "Remove Member";
  const finalWord = wordFor(report, label);
  const photoGoes = isModeratorsOnly(reason)
    ? "The reported photo and every identical photo in other events are deleted."
    : "The reported photo is deleted.";

  return {
    value: "REMOVE_MEMBER",
    label,
    description: escalationReasons.includes("TARGET_IS_SOLE_ORGANIZER")
      ? `Takes ${subject} out of this event. That isn’t possible while they are its only organizer: suspend the event or the account instead.`
      : `Takes ${subject} out of this event and bans them from joining again. ${
          isPhoto ? "The reported photo goes too, and you" : "You"
        } choose whether their other photos stay.`,
    consequences: [
      `${capitalized(subject)} is removed from “${eventTitle}” and can’t join it again, unless an organizer lifts the ban. They are told, but not why.`,
      ...(isPhoto ? [photoGoes] : []),
    ],
    done: `${capitalized(subject)} is removed from “${eventTitle}”.`,
    // The ban can be lifted again. A photo doesn't come back.
    finalWord: isPhoto ? finalWord : null,
    otherPhotos: { initial: reason === "CHILD_SAFETY" ? "DELETE" : "KEEP", finalWord },
  };
};

export const suspendEvent = ({ eventTitle }: Pick<Decided, "eventTitle">): Verdict => ({
  value: "SUSPEND_EVENT",
  label: "Suspend Event",
  description: "Hides its photos, cover and description from everyone in it, and stops all changes.",
  consequences: [
    `Nobody in “${eventTitle}” can see its photos, cover or description, or change anything. Its open reports about the event itself close as upheld, except those of an intimate image.`,
    "Its photos are kept for as long as it is suspended, also when its gallery closes meanwhile, unless nobody is in it any more. A moderator can restore the event on its page. A gallery that was still open then gets back the days it lost, rounded up to whole days.",
  ],
  done: `“${eventTitle}” is suspended.`,
  finalWord: null,
});

const wasHiddenFromAll = ({ reason, escalationReasons }: Decided) =>
  isModeratorsOnly(reason) ||
  reason === "NUDITY_OR_SEXUAL" ||
  reason === "VIOLENCE" ||
  escalationReasons.includes("HIDE_THRESHOLD_REACHED");

const DISMISS_REPORT = "Dismiss Report";

const LETS_GO = "the gallery has closed or nobody is in the event any more";

/** A dismissal after which photos go that only the reports it closes still kept. */
const dismissWithLoss = (report: Decided, count: number): Verdict => {
  const { targetType, photoId, eventTitle, reason } = report;
  // One photo is the reported one: a report keeps no other, unless the whole event goes with it.
  const isThePhoto = targetType === "PHOTO" && photoId !== null && count === 1;
  const photos = isThePhoto ? "the photo" : count === 1 ? "1 photo" : `${formatCount(count)} photos`;
  const [are, them] = count === 1 ? ["is", "it"] : ["are", "them"];

  return {
    value: "DISMISS",
    label: DISMISS_REPORT,
    description: `As of now, ${photos} ${are} then deleted for good: ${LETS_GO}, and nothing else keeps ${them}.`,
    consequences: [
      `As of now, ${photos} in “${eventTitle}” ${are} deleted for good within a day, because ${LETS_GO}. Only the reports this closes still keep ${them}.`,
      ...(targetType === "EVENT" && reason === "NON_CONSENSUAL_INTIMATE_IMAGE"
        ? ["The event’s cover shows again for everyone in it."]
        : []),
      `The person who reported ${targetType === "MEMBER" ? "them" : "it"} isn’t told.`,
    ],
    // Without the number, which may have changed by then.
    done: `The report on ${nameTarget(report)} is dismissed. ${
      isThePhoto ? "The photo is" : "Photos that only it kept are"
    } deleted within a day.`,
    finalWord: wordFor(report, DISMISS_REPORT),
  };
};

/** For when the API doesn't say how many. Not why it doesn't: that can be about the person looking. */
const withPossibleLoss = (verdict: Verdict): Verdict => ({
  ...verdict,
  description: `${verdict.description} If ${LETS_GO}, photos may be deleted for good.`,
  warning: {
    title: "Photos May Be Deleted",
    text: `If ${LETS_GO}, dismissing this report can delete photos for good.`,
  },
});

const dismissWithoutLoss = (report: Decided): Verdict => {
  const { targetType, photoId, eventTitle, reason, escalationReasons } = report;
  const base = {
    value: "DISMISS",
    label: DISMISS_REPORT,
    done: `The report on ${nameTarget(report)} is dismissed.`,
    finalWord: null,
  } as const;
  const otherReports = `If someone also reported ${
    targetType === "MEMBER" ? "them for child safety" : "it for child safety or as an intimate image"
  }, that report stays open.`;

  if (targetType === "MEMBER") {
    return {
      ...base,
      description: "They stay in the event, and so do their photos.",
      consequences: [
        `${capitalized(describeSubject(report))} stays in “${eventTitle}”. The person who reported them isn’t told.`,
        otherReports,
      ],
    };
  }
  if (targetType === "EVENT") {
    const isCover = reason === "NON_CONSENSUAL_INTIMATE_IMAGE";
    const isUnderReview = escalationReasons.includes("EVENT_UNDER_REVIEW");
    return {
      ...base,
      description: isCover ? "The cover stays and shows again for everyone in the event." : "The event stays as it is.",
      consequences: [
        `“${eventTitle}” stays${isCover ? ", and its cover shows again" : " as it is"}.${
          isUnderReview ? " If this is the last open report about it, people can join and add photos again." : ""
        } The person who reported it isn’t told.`,
        otherReports,
      ],
    };
  }
  if (!photoId) {
    return {
      ...base,
      description: "Closes the report without a finding. The photo is already deleted and stays so.",
      consequences: ["The report closes without a finding. The photo is already deleted and stays so.", otherReports],
    };
  }
  const isBack = wasHiddenFromAll(report);
  return {
    ...base,
    description: isBack
      ? "The photo stays and shows again for everyone in the event."
      : "The photo stays in the event.",
    consequences: [
      `The photo ${isBack ? "becomes visible to everyone in" : "stays in"} “${eventTitle}”${
        isBack ? " again" : ""
      }. The person who reported it isn’t told.`,
      `${otherReports}${isBack ? " The photo then stays hidden." : ""}`,
    ],
  };
};

const dismiss = (report: Decided): Verdict => {
  const count = report.photosDeletedIfDismissed;
  if (count === null) return withPossibleLoss(dismissWithoutLoss(report));
  return count > 0 ? dismissWithLoss(report, count) : dismissWithoutLoss(report);
};

const REPORT_FIRST = {
  title: "Report It First",
  text: "No report to the authorities is recorded here. If this is child sexual abuse material, report it and record the number first.",
};

const upheldVerdicts = (report: Decided, now: number): Verdict[] => {
  const { targetType, reason, reportedUserId, eventId } = report;

  if (targetType === "EVENT") {
    // Suspending an event leaves a report of an intimate image open: its cover needs an answer of its own.
    if (reason === "NON_CONSENSUAL_INTIMATE_IMAGE") return [removePhoto(report, now)];
    return eventId === null ? [] : [suspendEvent(report)];
  }

  const member = reportedUserId === null || eventId === null ? [] : [removeMember(report)];
  if (targetType === "MEMBER") return member;
  // The runbook has child safety take the member with everything they added.
  return reason === "CHILD_SAFETY" ? [...member, removePhoto(report, now)] : [removePhoto(report, now), ...member];
};

/** What a moderator can decide about an open report, the likeliest first. The API has the last word on each. */
export const verdictsFor = (report: Decided, now: number): Verdict[] => {
  const isReportMissing = report.reason === "CHILD_SAFETY" && report.authorityReportedAt === null;
  const upheld = upheldVerdicts(report, now);
  return [
    ...(isReportMissing ? upheld.map((verdict) => ({ ...verdict, warning: REPORT_FIRST })) : upheld),
    { ...dismiss(report), photosDeletedIfDismissed: report.photosDeletedIfDismissed },
  ];
};
