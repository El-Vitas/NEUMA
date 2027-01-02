---
name: verify
description: Use before saying a change to Neuma works. Boots the real app and checks the flow the change touches end to end, because unit tests can pass while the feature is broken. Lists the commands, the accounts, the flows worth checking and how to read the evidence.
metadata:
  version: '1.0'
  scope: [general]
  auto_invoke: 'Before declaring a UI, API, MCP or live-editing change done, or when asked to verify, test in the app or QA a change'
---

# Verify a change in the running app

A passing suite says the code does what the tests ask. It does not say the feature works. Run the change the way a
person or an agent would, and read the evidence, not the success message.

## 1. Boot the real thing

```bash
bun run check                     # format, lint and types first: about ten seconds
docker compose --env-file ~/.config/neuma/secrets.env --env-file ~/.config/neuma/neuma.env up -d --build
```

The app runs compiled in Docker: a source change only shows after the rebuild. Portal on `http://localhost:3110`,
API on `http://localhost:3100/api/v1`.

## 2. Drive it

Use Playwright with a real browser. Log in at `/login`; the admin password lives in `~/.config/neuma/admin-password`,
never print it. Do the action and read the result in the same call (a toast can be gone by the next one). For an
API or MCP change, call it over HTTP with a token and read the answer.

## 3. Flows that break things when they break

| Area | What to do | What proves it |
|---|---|---|
| Sign in and refresh | Log in, reload, wait for the access token to expire | Still signed in, no redirect loop |
| Page editing | Type, reload | The text is still there |
| Live editing | Open one page in two browsers, type in one | The other shows it without reloading |
| Versions | Edit, restore an older version, edit again | The restored version and the one it replaced are both in the history |
| Move and trash | Move a page under another, trash it, restore it | The tree and the counts match |
| Permissions | Open a restricted page as a person who is not on it | Refused, and nothing leaks in search or mentions |
| Uploads | Upload a small file, a file over the limit, no file | 201, the limit message, "Archivo requerido" |
| Collections | Filter, sort, group, add a row | Counts match the database, not just the screen |
| MCP | `tools/list`, then one read and one write | Same data as the portal shows |

In any screen, walk every action and look for text or buttons that leave their container.

## 4. Evidence, not reassurance

- A write: read it back from the database or from a second request, including the fields you did not touch.
- A filter: compare the filtered count with the unfiltered one. Equal counts mean the filter did nothing.
- A bug: reproduce it first, then show the same steps no longer break it.
- Say what you could not check and why, apart from what failed.

## 5. Leave nothing behind

Trash the pages you created, remove test users and tokens, and stop the containers you started.
