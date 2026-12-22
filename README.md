# Everglow Admin

The staff dashboard for Everglow, a shared photo album app: reports, accounts, events and how the product is doing. It will also hold the team's issue tracker.

It is at the start: today you can sign in and see an empty Overview.

## Run it

You need Node 24 and pnpm. pnpm switches to the version this repo asks for.

```bash
pnpm install
cp .env.example .env.local   # then fill it in
pnpm dev                     # http://localhost:3100
```

## Commands

| Command             | What it does                                     |
| ------------------- | ------------------------------------------------ |
| `pnpm dev`          | Runs the dashboard and reloads on change         |
| `pnpm check`        | Format, lint, types, tests and build, as CI does |
| `pnpm format`       | Formats every file                               |
| `pnpm test`         | Runs the tests                                   |
| `pnpm typecheck`    | Checks the types                                 |
| `pnpm api:generate` | Rebuilds the API client from Everglow's spec     |

`openapi-ts.config.ts` says which commit of Everglow the API client follows and which routes it covers.

## Environment variables

The server checks these when it starts and names any that are missing or wrong. A build needs none of them.

| Variable              | What it is                                                                    |
| --------------------- | ----------------------------------------------------------------------------- |
| `EVERGLOW_API_URL`    | Base URL of the Everglow API                                                  |
| `APP_BASE_URL`        | Where this dashboard runs, with no path                                       |
| `AUTH0_DOMAIN`        | The Auth0 tenant, without `https://`                                          |
| `AUTH0_CLIENT_ID`     | The dashboard's own Auth0 application                                         |
| `AUTH0_CLIENT_SECRET` | That application's secret                                                     |
| `AUTH0_AUDIENCE`      | The Everglow API's identifier in Auth0                                        |
| `AUTH0_SECRET`        | Encrypts the session cookie: 64 hex characters, different in each environment |

Both URLs must be `https`, except on `localhost`.

## Signing in

Staff sign in with Google, through Auth0. The API then decides who gets in: `GET /admin/me` refuses anyone who isn't a moderator or an admin.

- **Every page and route needs a session.** `proxy.ts` runs before all of them, and the few exceptions are named in `lib/auth/guard.ts`. A new page is protected without doing anything.
- **Every staff page also starts with `requireStaff()`**, which asks the API again on the server.
- **The access token stays on the server**, inside an encrypted cookie that scripts can't read.
- **A session ends** after an hour without use, and after 12 hours at most.

### Auth0

The dashboard has its own application in the Everglow tenant, apart from the phone app's:

- Type: Regular Web Application, with the Authorization Code grant only
- Allowed Callback URLs: `<APP_BASE_URL>/auth/callback`
- Allowed Logout URLs: `<APP_BASE_URL>/sign-in`
- Connections: Google only
- API access: user access to the Everglow API, and no refresh tokens

## Working on it

Read [AGENTS.md](AGENTS.md) first: branches, commits, pull requests and code rules.

## License

None. The code is public to read, and all rights are reserved.
