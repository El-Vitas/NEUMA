# AGENTS.md — Web

> Web-specific conventions. Inherits all standards from `AGENTS.md` at the repo root.

## Stack

- Next.js 16 (App Router, Server Components)
- React 19
- TypeScript strict
- Tailwind CSS 4
- bun

## Next.js Architecture (Strict)

### Directory Structure (Thin Router, Thick Modules)

Domain-Driven Design. `app/` is for routing only. Logic lives in `modules/`.

```text
app/                     # Routing layer (Pages, Layouts)
modules/                 # Domain layer (Business Logic)
shared/                  # Utilities & UI Kit
```

### Server vs Client Components

- **Default to Server Components:** Use them for data fetching and initial render.
- **"use client" only when needed:** Only for `useState`, `useEffect`, or event listeners.

### Data Fetching — Server First

All API communication goes through the Next.js server. A client component NEVER calls `fetch()` directly to the backend or uses an HTTP client from the browser.

```
Client (React) → Server Action/Query (Next.js) → API Backend (NestJS)
```

- **Mutations (POST/PUT/PATCH/DELETE):** Server actions (`server/actions/`). The component calls the action, the action uses `apiServer` (or `fetch` for multipart), invalidates cache with `updateTag()`, and returns the result.
- **Reads (GET):** Server queries (`server/queries/`). The parent Server Component calls the query with `await`. The exported query wraps a private cached function in `withQuery` (`shared/lib/with-query.lib.ts`), which reads the session cookie and passes the token in; the cached function calls `apiRequest(endpoint, accessToken)`. `apiServer` reads cookies, so it never runs inside `'use cache'`.
- **No direct `fetch()` calls in client components.** No exceptions. Server actions may use `fetch()` because they run on the server.
- **No `useEffect` for API calls.** Client-side fetching is an anti-pattern for initial data.
- **`import "server-only"`** at the top of every server file (queries, actions, server utilities).

## Components

- **One component per file.** No exceptions.
- **Props as `IProps`.** All component props are declared as `interface IProps` co-located at the top of the component file.
- **Decouple sub-components.** If a component renders internal sub-components, extract them to their own files. A component should not define sub-components inline.
- **Leaf Pattern:** Push `"use client"` boundaries down to the smallest possible component. Server Components wrap Client Components, not the other way.
- **Responsive by default.** Every component must work across all viewports — mobile, tablet, desktop. No horizontal overflow, no content cut off. Test at 320px width. Use Tailwind responsive prefixes (`sm:`, `md:`, `lg:`, `xl:`) instead of hidden duplicate components.

## Action Buttons

People read from top left to bottom right, so **the decision goes at the bottom right**.

- The action that submits or confirms sits at the bottom right of its form, dialog or panel. Two actions go there together.
- Use `FormActions` in forms and `DialogFooter` in dialogs instead of placing buttons by hand.
- The only exception is a deliberately different layout, such as full-width buttons, side by side or stacked as on mobile.

## Server Actions

- **One client:** every action is built with `actionClient.inputSchema(schema).action(...)` (`lib/safe-action.ts`). Actions in `server/actions/` run their body inside `withAction({ action: '<name>' }, ...)` (`shared/lib/with-action.lib.ts`), which logs it with its duration.
- **Invalidate cache after mutations.** Always call `updateTag()` after creates, updates, and deletes.
- **Actions mutate, Components read.** An action should not return rendered data — just the result.

## Environment Variables

- **Never use `process.env` directly.** All env vars go through a typed config object validated with Zod at `config/env.config.ts`.
- **Export a typed `env` object** from `config/env.config.ts` using `envSchema.parse(process.env)` — fail fast at startup.
- **Import `env` everywhere** instead of reading `process.env`. Server Components, Server Actions, `lib/`, and `config/` all consume the typed object.
- **Public env vars** (`NEXT_PUBLIC_*`) must also be declared in the schema. Next.js inlines them at build time; validation still catches missing values early.
- **Default values** are defined in the Zod schema, not with `??` or `||` in service code.

## Module Structure

```
<module>/
├── types/          # TypeScript types & interfaces (no runtime code)
├── constants/      # Enums, status maps, option arrays, magic numbers, cache tags, routes
├── lib/            # Pure functions, formatters, parsers (no React, no server I/O)
├── schemas/        # Zod schemas
├── hooks/          # Custom React hooks (use*)
├── components/     # React components (leafs, sub-components)
├── views/          # Page-level components consumed by app/
└── server/
    ├── queries/    # Data fetching (use cache) — reads only
    ├── actions/    # Mutations via NSA — writes only
    └── lib/        # Server-only utilities (auth, permissions, server helpers)
```

App-level folders (`config/`, `lib/`, `types/`, `shared/`) follow the same rules but are not per module.

### Submodules

A module that grows past roughly **60 files** is split into submodules. A submodule
is a module: it has the same folders (`types/`, `constants/`, `lib/`, `hooks/`,
`components/`, `schemas/`, `server/`), and it holds everything one coherent
concern needs.

```
<module>/
├── types/ constants/ lib/ schemas/ server/   # the module's own shared core
├── <submodule>/
│   ├── types/ constants/ lib/ components/ …  # same folders, one concern
│   └── <sub-submodule>/                      # only when a submodule itself outgrows 60
└── <submodule>/
```

Three rules decide what goes where:

- **A submodule is a concern, not a size.** Six files that are all one idea earn
  their own folder; sixty files that are three ideas do not stay in one. Split by
  what the code is _about_ — the editor, the trash, the attachments — never by
  what layer it belongs to.
- **What two submodules both need belongs to the module's core**, not copied into
  each and not reached for sideways. If `editor/` and `appearance/` both need
  `PageSummary`, it lives in `<module>/types/`.
- **Depth is earned.** A second level only exists where a submodule is itself too
  big to read. Most submodules are one level and should stay that way.

A submodule may import from its own module's core and from `shared/`. Reaching
into another _module_ stays forbidden, exactly as before.

## Naming Convention

Dot-separated. No kebab-case. Hierarchy reads left to right: broader → narrower.

| Type           | Pattern                                      | Examples                                         |
| -------------- | -------------------------------------------- | ------------------------------------------------ |
| Types          | `{entity}.types.ts`                          | `auth.types.ts`, `portal.types.ts`               |
| Constants      | `{entity}.constants.ts`                      | `auth.constants.ts`, `table.constants.ts`        |
| Lib            | `{entity}.lib.ts`                            | `auth.lib.ts`, `account.lib.ts`                  |
| Schemas        | `{entity}.schemas.ts`                        | `auth.schemas.ts`, `profile.schemas.ts`          |
| Hooks          | `{entity}.hooks.ts`                          | `auth.hooks.ts`, `portal.hooks.ts`               |
| Views          | `{entity}.view.tsx`                          | `auth.login.view.tsx`, `account.view.tsx`        |
| Components     | `{entity}.{component}.tsx`                   | `auth.login.form.tsx`, `user.table.tsx`          |
| Sub-components | `{entity}.{component}.{sub}.tsx`             | `user.table.section.tsx`, `user.form.dialog.tsx` |
| Queries        | `{entity}.queries.ts` (in `server/queries/`) | `account.queries.ts`, `user.queries.ts`          |
| Actions        | `{entity}.actions.ts` (in `server/actions/`) | `profile.actions.ts`, `auth.actions.ts`          |
| Server lib     | `{entity}.server.ts` (in `server/lib/`)      | `auth.server.ts`, `permissions.server.ts`        |

> Sub-component dot-suffix creates a visual hierarchy: `order.table.section.tsx` is
> clearly part of `order.table.tsx`, without nested folders.

Non-module paths (`shared/`, `config/`, etc.) follow the same rule: `api.client.ts`,
`use.data-table.hook.ts`, `safe-action.constants.ts`.

## Caching

- **All queries use `'use cache'`.** The private cached function in each query file starts with `'use cache'` and calls `cacheLife` and `cacheTag` from `next/cache`. The token is one of its arguments, so each session gets its own cache entry.
- **`cacheLife()` duration** set per query: `"seconds"`, `"minutes"`, `"hours"`, `"days"`, `"weeks"`.
- **`cacheTag()` for selective invalidation.** Tag individual items (`user-${id}`) and collections (`users`). Invalidate with `updateTag()` in actions.
- **Cache tags in constants**, named `*_CACHE_TAG`: in the module's `constants/`, or in `shared/constants/` when several modules use them. A tag for one item is a function, e.g. `PAGES_CACHE_TAG(spaceId)`.

## Routes

- **Routes as constants.** All application routes defined in a single `routes.constants.ts` (or `routes.ts`). Never hardcode paths like `/dashboard/orders`.
- **Import and reference.** Use the constant everywhere: `<Link href={routes.orders.detail(id)}>`.

## Path Aliases

| Alias            | Maps to                 |
| ---------------- | ----------------------- |
| `@/modules/*`    | `./modules/*`           |
| `@/shared/*`     | `./shared/*`            |
| `@/app/*`        | `./app/*`               |
| `@/lib/*`        | `./lib/*`               |
| `@/components/*` | `./shared/components/*` |
| `@/hooks/*`      | `./shared/hooks/*`      |
| `@/config/*`     | `./config/*`            |
| `@/types/*`      | `./types/*`             |
| `@/i18n/*`       | `./i18n/*`              |

## Testing

### Stack

- **Bun test** (happy-dom via `@happy-dom/global-registrator`), RTL, MSW 3 (setupServer)
- Run them with `bun run test`: `--isolate` keeps one file's mocks out of the next.

### Structure

```
tests/
├── unit/                     # mirrors the app: modules/, shared/, lib/, i18n/, app/
├── mocks/
│   ├── server.ts             # setupServer
│   └── handlers/             # one per domain
└── bun-setup.ts              # happy-dom registration + MSW lifecycle
```

`bunfig.toml` preloads `tests/bun-setup.ts` and roots the runner at `tests/`.

### What & How

| What                               | Tool                        |
| ---------------------------------- | --------------------------- |
| Client Components                  | RTL + MSW                   |
| Sync Server Components             | RTL                         |
| Async Server Components            | ❌ (E2E)                    |
| Server Actions                     | Logic function in isolation |
| Pure functions, schemas, constants | Direct `bun test`, no MSW   |

### Rules

- Unit tests mirror the app. `tests/unit/modules/auth/lib/auth.token.expiry.lib.spec.ts` → `modules/auth/lib/auth.token.expiry.lib.ts`.
- Components and client code reach the network through MSW: default handlers in `handlers/` for the happy path, `server.use(...)` for per-test overrides.
- `onUnhandledFrame: 'error'` — any unmatched fetch fails the test.
- A test that must replace `fetch` itself uses `installFetchMock` (`tests/mocks/global-fetch.mock.ts`), which installs it above MSW's interceptor.
- Server code is tested with `mock.module` for what only exists inside a Next request, such as `server-only` and `next/headers`. Import the module under test after the mocks.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
