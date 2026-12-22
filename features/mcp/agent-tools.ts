/** What an agent can ask for. The MCP server offers these and the Agents page lists them, so neither can say more. */
export const agentTools = [
  { name: "search_issues", does: "Find issues by text, status, person, label or project", makesChanges: false },
  { name: "get_issue", does: "Read one issue with its sub-issues and comments", makesChanges: false },
  { name: "list_options", does: "List the statuses, labels, projects and people to choose from", makesChanges: false },
] as const;

export type AgentToolName = (typeof agentTools)[number]["name"];
