import { Note } from "@/components/ui/note";

type ConsequencesProps = {
  warning?: { title: string; text: string };
  /** A paragraph each. */
  texts: string[];
};

/** What a dialog says before its change is made. */
export const Consequences = ({ warning, texts }: ConsequencesProps) => (
  <>
    {warning && (
      <Note tone="amber" title={warning.title}>
        {warning.text}
      </Note>
    )}
    {texts.map((text) => (
      <p key={text}>{text}</p>
    ))}
  </>
);
