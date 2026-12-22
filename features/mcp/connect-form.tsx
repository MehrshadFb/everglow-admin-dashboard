"use client";

import { type FormEvent, useState } from "react";
import { Button, PageLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceCards } from "@/components/ui/choice-cards";
import { SelectField, TextField } from "@/components/ui/field";
import { Note } from "@/components/ui/note";
import { AGENTS_PATH } from "@/features/mcp/agents-view";
import { Connected } from "@/features/mcp/connected";
import { connectOwnAgent } from "@/features/work/actions";
import { type AgentName, CHANGES_PER_HOUR, CONFIRMATION_HOURS, KEY_DAYS } from "@/features/work/agent-rules";
import { helpFor } from "@/features/work/refusals";
import { useAnswer, useFocusOnRefusal } from "@/features/work/use-answer";

const agents: { value: AgentName; label: string }[] = [
  { value: "CLAUDE", label: "Claude Code" },
  { value: "CURSOR", label: "Cursor" },
  { value: "OTHER", label: "Another Tool" },
];

const accesses = [
  { value: "read", label: "Read Only", description: "It can search and read issues and comments." },
  {
    value: "write",
    label: "Read and Write",
    description: `It can also create issues, change them and comment, up to ${CHANGES_PER_HOUR} times an hour.`,
  },
] as const;

const lengths = KEY_DAYS.map((days) => ({ value: String(days), label: `${days} days` }));

export const ConnectForm = ({ address }: { /** Where agents call. */ address: string }) => {
  const { isBusy, refusal, send } = useAnswer();
  const formRef = useFocusOnRefusal(refusal);
  const [agent, setAgent] = useState<AgentName>("CLAUDE");
  const [label, setLabel] = useState("");
  const [access, setAccess] = useState<(typeof accesses)[number]["value"]>("read");
  const [days, setDays] = useState(String(KEY_DAYS[0]));
  const [agentKey, setAgentKey] = useState<string | null>(null);

  if (agentKey) return <Connected agent={agent} address={address} agentKey={agentKey} />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const length = KEY_DAYS.find((choice) => String(choice) === days) ?? KEY_DAYS[0];
    const answer = await send(() => connectOwnAgent({ agent, label, canWrite: access === "write", days: length }));
    if (answer && !answer.refusal) setAgentKey(answer.saved);
  };

  return (
    <form ref={formRef} onSubmit={submit}>
      <Card title="What It May Do">
        {refusal && (
          <Note tone="red" role="alert" title="Not Connected">
            {refusal.message}
          </Note>
        )}
        <ChoiceCards
          label="Agent"
          isLabelShown
          isInline
          name="agent"
          choices={agents}
          value={agent}
          onChange={setAgent}
        />
        <TextField
          label="Where It Runs"
          required
          maxLength={60}
          autoComplete="off"
          value={label}
          onChange={({ target }) => setLabel(target.value)}
          hint="To tell your agents apart, such as “Work laptop”."
          error={helpFor(refusal, "label")}
        />
        <ChoiceCards
          label="Access"
          isLabelShown
          name="access"
          choices={[...accesses]}
          value={access}
          onChange={setAccess}
        />
        <SelectField
          label="Key Works For"
          value={days}
          onChange={({ target }) => setDays(target.value)}
          options={lengths}
          hint={`After that, connect the agent again. It also pauses when you haven’t opened the dashboard for ${CONFIRMATION_HOURS} hours, until you do.`}
        />
        <Note>
          The agent acts for you, and only you. Every change shows its name and yours, so you answer for what it does.
        </Note>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" type="submit" isBusy={isBusy}>
            {isBusy ? "Connecting…" : "Connect Agent"}
          </Button>
          <PageLink href={AGENTS_PATH}>Cancel</PageLink>
        </div>
      </Card>
    </form>
  );
};
