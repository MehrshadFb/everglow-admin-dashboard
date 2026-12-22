import "server-only";
import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import type { z } from "zod";
import { type AgentToolName, agentTools } from "@/features/mcp/agent-tools";
import { refuse, refuseWith } from "@/features/mcp/answers";
import { NotAChoice } from "@/features/mcp/choose";
import type { Actor } from "@/features/work/access";
import type { findAgent } from "@/features/work/agent-connections";
import { WorkError } from "@/features/work/work-error";

export type Agent = Awaited<ReturnType<typeof findAgent>>;

type Tool<Input extends z.ZodObject> = {
  description: string;
  input: Input;
  run: (actor: Actor, input: z.output<Input>) => Promise<CallToolResult>;
};

export type AddTool = <Input extends z.ZodObject>(name: AgentToolName, tool: Tool<Input>) => void;

/** Who called what and how it went. Never what was in it. */
const log = (agent: Agent, tool: AgentToolName, result: string, startedAt: number) => {
  const ms = Math.round(performance.now() - startedAt);
  console.info(JSON.stringify({ event: "mcp.tool", connection: agent.actor.connectionId, tool, result, ms }));
};

/** Every tool goes through here, so that each asks first whether this agent may do anything, and none lets text out. */
export const toolAdder =
  (server: McpServer, agent: Agent): AddTool =>
  (name, { description, input, run }) => {
    const makesChanges = agentTools.some((tool) => tool.name === name && tool.makesChanges);
    // Offering what would only be refused wastes the agent's time. The tracker refuses it all the same.
    if (makesChanges && !agent.actor.canWrite) return;

    const call = async (values: unknown): Promise<CallToolResult> => {
      const startedAt = performance.now();
      const finish = (result: string, answer: CallToolResult) => {
        log(agent, name, result, startedAt);
        return answer;
      };

      try {
        if (agent.stopped) throw new WorkError(agent.stopped);
        return finish("ok", await run(agent.actor, input.parse(values)));
      } catch (error) {
        if (error instanceof WorkError) return finish(error.code, refuseWith(error, agent.personName));
        if (error instanceof NotAChoice) return finish("NOT_A_CHOICE", refuse(error.message));
        // The message of an unknown error can hold what was being saved.
        const kind = error instanceof Error ? error.name : "unknown";
        return finish(
          `FAILED ${kind}`,
          refuse(
            "Something went wrong here, and it may or may not have been saved. Look with search_issues or get_issue " +
              "before you try again, and tell the person you work for if it keeps happening.",
          ),
        );
      }
    };

    server.registerTool(
      name,
      {
        description,
        inputSchema: input as z.ZodObject,
        annotations: {
          readOnlyHint: !makesChanges,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      call,
    );
  };
