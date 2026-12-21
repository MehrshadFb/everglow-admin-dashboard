# Everglow Admin

The staff dashboard for Everglow, a shared photo album app: reports, accounts, events and how the product is doing. It will also hold the team's issue tracker.

It is at the start: today there is one empty page.

## Run it

You need Node 24 and pnpm. pnpm switches to the version this repo asks for.

```bash
pnpm install
cp .env.example .env.local   # then fill it in
pnpm dev                     # http://localhost:3100
```

## Commands

| Command          | What it does                                     |
| ---------------- | ------------------------------------------------ |
| `pnpm dev`       | Runs the dashboard and reloads on change         |
| `pnpm check`     | Format, lint, types, tests and build, as CI does |
| `pnpm format`    | Formats every file                               |
| `pnpm test`      | Runs the tests                                   |
| `pnpm typecheck` | Checks the types                                 |

## Environment variables

The server checks these when it starts and names any that are missing or wrong.

| Variable           | What it is                   |
| ------------------ | ---------------------------- |
| `EVERGLOW_API_URL` | Base URL of the Everglow API |

## Working on it

Read [AGENTS.md](AGENTS.md) first: branches, commits, pull requests and code rules.

## License

None. The code is public to read, and all rights are reserved.
