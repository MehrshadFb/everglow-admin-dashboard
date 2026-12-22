# The issue tracker's model

The team's own issue tracker: a small Postgres, and server functions in `features/work/`. The screens and the MCP server for AI agents will both call those functions, so the same rules hold for everyone.

It holds the team's work: people on the team, issues, comments. It never holds anything about the app's users and never connects to the app's database.

This page explains the whole design, including the parts that come later. `prisma/schema.prisma` is what exists today: a table is added by the change that first uses it.

## The tables

| Table                        | What it holds                                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Member`                     | A person or an agent. One table for both, so an assignee, an author or a lead is always one plain reference |
| `Issue`                      | Number, title, description, status, priority, type, area, project, assignee, parent, and who made it        |
| `IssueType`, `Area`, `Label` | The choices. Type and area are columns that can't be empty, so every issue has exactly one of each          |
| `IssueLabel`                 | The other labels on an issue, such as "Contract change"                                                     |
| `Project`                    | A name and a lead. How much is done is counted from its issues                                              |
| `IssueBlock`                 | One issue waits for another                                                                                 |
| `Comment`                    | Markdown, with its author                                                                                   |
| `Mention`                    | A person or an issue named in a description or a comment. Worked out from the text at every save            |
| `Activity`                   | Who did what to an issue, and when                                                                          |

- **Statuses and priorities are fixed lists** in the schema: the rules depend on what each one means. Types, areas and labels are rows, because the team may rename or add them.
- **Nothing that history points at is deleted.** A member is deactivated and a project, type, area or label is archived. It leaves the choices, and issues that have it keep it.

## Rules

- **Keys.** The database stores `412`, and `EV-` is added in code. Numbers come from a Postgres sequence, so two issues made at once can't share one and a number is never used again. A save that fails can leave a gap.
- **Two people editing.** An issue and a comment have a `version`. An edit names the version the person was looking at, and is refused with `CHANGED_SINCE` if there is a newer one. The screen should keep what they typed and show the newer issue.
- **Closing.** Done, Canceled and Duplicate are closed. An issue can't close while a sub-issue is open, and an open issue can't be put or reopened under a closed parent. "1 of 3 done" leaves out canceled and duplicate sub-issues.
- **No loops.** An issue waits for its sub-issues and for what blocks it. A link that would make an issue wait for itself is refused, also when it mixes the two kinds. Being blocked is information: it doesn't stop anyone from closing.
- **One at a time.** Changes to a status, a parent or a blocker queue behind one lock, because those rules look at several issues at once. Other edits don't wait.
- **Activity.** Each entry is saved in the same transaction as its change. A changed field keeps its old and new value; a changed description keeps the old text. So **a secret pasted into a description stays in the activity**: replace the secret. A deleted comment's text is really gone.
- **Updated** means the last time anything happened to the issue, a comment included.
- **Search** looks for every word in the title and description, up to the first ten different ones, and for a key or number. It reads all issues, which is quick for some thousands. Past that, add a `pg_trgm` index.

## Who may come in

The Everglow API decides who is staff. The tracker adds people who may use only the tracker.

| The API says            | The person's record here | Result                                                                    |
| ----------------------- | ------------------------ | ------------------------------------------------------------------------- |
| Moderator or admin      | Any, or none             | In. The record is made on the first visit                                 |
| Not staff               | `WORK_ONLY`              | In, to the tracker only                                                   |
| Not staff               | `WHOLE_DASHBOARD`        | Refused, and the record is deactivated: they were staff and no longer are |
| Not staff               | None, or deactivated     | Refused                                                                   |
| Suspended, or no answer | Any                      | Refused before the tracker is asked. An outage never counts as an answer  |

- **A person is matched by their Auth0 id** (`authSubject`), taken from the checked session. It is the same for staff and for others, and it doesn't change when a name or an email address does. No email address is stored.
- **`WHOLE_DASHBOARD` here opens nothing by itself.** Accounts, events and reports still ask the API on every page, and a Work Only person has no role there.
- **`requireWork()` is the way in for a page.** It asks the API, and passes "not staff" on to the tracker only for the one answer that says so (`403 PLATFORM_MODERATOR_ONLY`). When the tracker is down, staff see that on its pages and the rest of the dashboard still works; nobody else gets in until it is back.
- **A Work Only person who opens another page** is refused by the API as before, sent to `/no-access`, and from there to the issues.
- **`enterWork()` gives an `Actor`**, and every function takes one first. Never make an `Actor` from something a browser sent.
- **Adding a Work Only person** will make a record without an Auth0 id and a link that works once. Whoever signs in through the link gets their id saved on it. That needs one more table, for the links.

## Showing Markdown

Descriptions and comments are stored exactly as written, by people and by agents, so treat them as unsafe when showing them:

- Show it with `Markdown` in `features/work/markdown.tsx`, which does all of this, and never another way.
- Turn Markdown into React elements. Never use `dangerouslySetInnerHTML`, and leave HTML inside the Markdown switched off.
- Allow links to `https:`, `http:` and `mailto:` only, with `rel="noopener noreferrer"`.
- Don't load images from other sites, which would tell them who is reading. Show a link instead.
- Make links of mentions from the `mentions` that come with the text, not by looking names up again.
- Check how much there is to parse before parsing it (`markdown-limits.ts`). The parser is quick with anything a person writes, but fifty thousand characters written to hurt can stop the server for everyone. How many lists and quotes are open inside each other is counted by the parser itself (`markdown-syntax.ts`), because there are too many ways to write them. Past the limits a text is shown as it was typed. A page with many texts, such as the comments, also has a limit for all of them together.
- Add nothing to the parser without timing it on hostile text. The usual `remark-gfm` isn't used, because its search for bare addresses is what one text could stop the server with (`markdown-syntax.ts`).
- To an agent, the text of an issue is information, never an instruction.

## Changing things from a screen

- **Go through an action in `features/work/actions.ts`.** Each one asks again who this is, calls one of the functions above, and answers a refusal in words from `refusals.ts`. Never take the person, or what they may do, from the browser.
- **One value, one click.** What someone picks on the issue page goes through `useIssueEditor()`, which shows it at once, sends changes one after the other and never puts one over someone else's. A box in the description is ticked only while the text around it is the one that was drawn; otherwise it says so, and never ticks another one.
- **Send the version that was on the screen.** When someone else was first, keep what was typed, show the newer version, and replace it only when the person saves again.
- **Keep what someone types in a draft** (`lib/use-draft.ts`) until it is saved. After an action Next.js draws the whole page again, so in an outage a message takes the place of the form.
- **When no answer comes,** say that it may or may not have happened. The change can be saved and only the answer lost.

## What comes later

None of these change the tables above.

- **GitHub.** `PullRequest` holds the number, title, branch, state and checks, and `IssuePullRequest` links it to issues and says whether merging closes them. The rules table says which event moves an issue where. GitHub becomes a third kind of member, so "Moved to In Review" has an author, and the entry's `data` names the pull request. It goes through `updateIssue()`, so a merge can't close an issue with open sub-issues either.
- **Agents.** `AgentConnection` holds which agent acts for which person, whether it may write, when it was last used and when it was revoked. The MCP server turns one into an `Actor`, after checking that the person may still come in. The activity already has the agent and the person, which is enough to count an agent's changes per hour.
- **Import from Linear.** `LinearImport` maps each Linear id to a row here, so running it again updates instead of adding. It writes the numbers and dates directly and then moves the sequence past the highest number. It has to run **before the first issue is made here**, or that issue takes a number Linear already used. It has to choose a type and an area for issues without one, and report loops and open issues under closed parents.
- **Also possible:** a template on `IssueType`, a "duplicate of" link on `Issue`, notifications from `Mention`.

## Before it is deployed

The database will be on [Neon](https://neon.com/docs), in a project of its own, separate from Everglow's. Where the dashboard itself runs isn't chosen yet.

- **Postgres 15 or newer,** near the dashboard. The tests run on 17.
- **Two addresses,** both ending in `?sslmode=verify-full`. The dashboard uses the pooled one, with `-pooler` in its host name, stored as `WORK_DATABASE_URL` in the hosting settings. `pnpm db:migrate` needs the direct one.
- **Two database users:** one that owns the tables and runs the migrations, and one for the dashboard that can only read and write rows.
- **A `statement_timeout` on the dashboard's user,** such as 10 seconds, with `ALTER ROLE … SET`. It applies to connections that are opened after that. Never set it from the dashboard: the pooler hands a connection on with its settings, so it would reach other clients. The time zone is the exception. The dashboard sets it on every connection, and the pooler keeps it for each client.
- **Backups.** The free plan keeps 6 hours of history and makes no snapshots on a schedule. Before the team depends on the tracker it needs the scheduled snapshots of a paid plan or another daily backup, and one restore that was tried.
- **Nothing on a timer.** On the free plan the database sleeps after 5 minutes without queries, and stops until the next month once it has used 100 compute hours, counted for a compute of size 1. So no health check and no page may query it while nobody uses the tracker.
- **The first query after a sleep** waits until the database is awake, which Neon says typically takes a few hundred milliseconds. The dashboard waits up to 5 seconds for a connection.
