# NEUMA

**English** · [Español](./README.es.md)

[![CI](https://github.com/El-Vitas/neuma/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/El-Vitas/neuma/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![MCP server](https://img.shields.io/badge/MCP-server-111111)

**Neural Enterprise Unified Memory & Agents.** The company brain: every block is a neuron, every link a synapse, and agents think with it.

https://github.com/user-attachments/assets/86762689-74af-40d6-b593-8a1d1f256126

NEUMA is an organization's internal memory. Everything is a block, even the page: spaces with pages that several people edit live, collections with views, full-text search and backlinks. AI agents work in it like one more person, through an MCP server with the same permissions as the application.

**Agents first.** NEUMA is designed for AI agents before people. It is not enough for an agent to be able to do what a person does: NEUMA invents tools, algorithms and structures built around how an agent works, with precise, citable context, changes since its last visit and actions that can be previewed. The portal exists and is used, but the product is a memory that agents think with (see "Product Principle: Agent First" in `AGENTS.md`).

For agents, NEUMA is a unified memory architecture (*Neural Enterprise Unified Memory Architecture*): every piece of knowledge has a stable id that can be cited, is linked to others and is found with a search, and each agent only sees what the person who owns its token can read.

The name also comes from neumes, the first musical notation: small signs that, together, form the chant. Here every block is a neume.

Each deployment serves a single organization, and only people for whom an administrator creates an account get in.

## Features

Everything shown here is the real application, recorded with sample data.

### Writing

You write as in any modern editor, and everything you write is a block.

![Writing with formatting, mentions and a to-do list](docs/assets/readme/en-writing.gif)

- Markdown shortcuts while typing: `##` for a heading, `-` for a list, `/` for the block menu.
- Bold, italic, underline, strikethrough, code, text color and highlight, with a formatting bar on selection.
- Mentions of pages, people and dates with `@`, and links.
- Emoji and inline formulas.
- Pasting content from elsewhere keeps its structure.
- Find within the page, see its outline, and save without pressing anything.

### Blocks

A page is a tree of blocks, and every block supports the same actions.

![Columns with a code block and an embedded video](docs/assets/readme/en-blocks-columns.png)

![Architecture diagram drawn with each product's logo](docs/assets/readme/en-blocks-diagram.png)

![Table, LaTeX formula and to-do list](docs/assets/readme/en-blocks-table.png)

- **Types:** paragraph, headings, bulleted, numbered and to-do lists, toggle, quote, divider, callout, code, table, image, attached file, PDF, video and audio, embeds (YouTube, Vimeo, Loom, Figma), bookmarks, Mermaid diagrams with product logos, LaTeX formulas, page outline, columns, subpage, link to another page, collection, synced block and button.
- **Actions on any block:** create it anywhere, select several, move it with the mouse or the keyboard, nest it, turn it into another type, duplicate it, color it, link to that block, comment on it, send it to another page, turn it into a page, and undo any change.
- A block the application does not understand is kept as it is.

### Collections

A page can carry properties, and its child pages become rows.

![A collection seen as a table, board, list, calendar and gallery](docs/assets/readme/en-collections.gif)

- Table, board, list, gallery and calendar views over the same data, and several views per collection.
- Filter, sort, group, search within, and choose which columns to show.
- Charts over the collection's data.
- Edit several rows at once and reorder by dragging.
- Text, number, single and multiple select, person, date and checkbox properties.
- Every row is a full page with its own content.

### Pages and navigation

![Full-text search with the matching snippet](docs/assets/readme/en-search.png)

![Quick finder with Ctrl+K](docs/assets/readme/en-quick-finder.png)

- A side tree with every space, reordered by dragging.
- Pages nested without limit, with icon, cover and breadcrumbs.
- Move, duplicate, trash, restore and delete forever.
- Favorites, recent pages and actions on several pages at once.
- Full-text search by page and by block, filtered by space, type, author, date and verified pages.
- A keyboard quick finder, a preview of a page without opening it, and opening a page side by side.
- Lock a page so nobody edits it by accident, and mark it as verified.
- Export a page to Markdown, or several pages in an archive with their attachments and links.

### Collaboration

Two people write on the same page and each sees what the other does.

![Live editing: what is typed in dark mode shows up at once on the other screen](docs/assets/readme/en-live-editing.gif)

![A conversation about a few words of a block](docs/assets/readme/en-comments.png)

![A page's version history](docs/assets/readme/en-history.png)

- Live editing with presence: you see who is on the page.
- Comments on a block or on a few words of it, with replies, mentions and resolving the conversation.
- Version history, with the option to restore an earlier version.
- Internal, restricted or private spaces.

### Agents

An AI agent works in NEUMA like one more person, through an MCP server, and can never do more than the person who owns its token.

![An agent writes through MCP and the page updates live for whoever is looking at it](docs/assets/readme/en-agent.gif)

![A token's permissions: one space, read and write, 90 days](docs/assets/readme/en-token-permissions.png)

- An MCP server at `/api/v1/mcp` with about 37 tools: search, read, write and move blocks, rows, views, templates, comments, trash, files, diagram icons and formula testing.
- Tokens scoped to all spaces, one space or one page, with read, write, full or custom level, and an expiry.
- Every piece of knowledge has a stable id the agent can cite.
- Every action of an agent is recorded, and administrators see and revoke everyone's tokens.

The full list of what NEUMA must do, with what is already tested, lives in `docs/scope/verification/`.

## How it works

```mermaid
flowchart LR
  person["Person in the portal<br/>Next.js, IndexedDB cache"] -->|REST and live channel| services
  agent["AI agent"] -->|MCP with a scoped token| services
  subgraph backend["Backend: NestJS on its Node adapter and Bun"]
    services["One set of services<br/>permissions, versions, audit"]
  end
  services --> db[("PostgreSQL 18<br/>blocks and full-text search")]
  services -->|change notices| person
```

The person and the agent go through the same services, so an agent can never do what the owner of its token could not.

## Engineering decisions

Every decision is written down as an ADR in `docs/architecture/adr/`, with the alternatives that were rejected. These are the ones that shape the product:

- **Everything is a block, even the page** ([ADR 021](docs/architecture/adr/021-everything-is-a-block.md)). Permissions, moves, links, versions and trash are solved once for every block, instead of once for pages and again for their content. Search and backlinks are read from the blocks, so they are current as soon as a change is confirmed.
- **Views are database queries** ([ADR 025](docs/architecture/adr/025-views-as-reducer-queries.md)). A table, board or calendar is a query that PostgreSQL answers with a key cursor, so a large collection is paged instead of cut off.
- **Live change notices per collection** ([ADR 026](docs/architecture/adr/026-collection-change-notices.md)). When someone moves a card, everyone looking at that collection sees it without reloading, once the server has checked that they can read it.
- **The page tree loads on demand** ([ADR 030](docs/architecture/adr/030-page-tree-on-demand.md)). In a space with 12,000 pages, opening a page used to download a 40 MB document with the whole space. Now it fetches only the branch on screen.
- **Sessions can be revoked** ([ADR 018](docs/architecture/adr/018-revoke-sessions-with-a-token-version.md)). Signing out or changing the password ends every open session, through a version number on the account instead of a list of tokens.
- **Each integration test run gets its own database** ([ADR 011](docs/architecture/adr/011-isolate-integration-tests-by-database.md)), so the tests run against a real PostgreSQL without stepping on each other.

The conventions are enforced, not only written. Custom ESLint rules, GritQL plugins and dependency-cruiser check module boundaries and file layout. Property tests try thousands of inputs against the rules that must always hold, and TLA+ and Lean models in `formal/` check the parts where the order of events can lose data or a permission rule must hold for every input. CI runs format, lint, types, the test suites, the formal models and a gitleaks scan over the whole history, with actions pinned by SHA and images by digest.

## Structure

| Workspace | What it is | Port |
|---|---|---|
| `apps/backend` | NestJS 12 API on its Node adapter and Bun, the MCP server and the editor's live channel | 3000 |
| `apps/portal` | Next.js 16 (App Router), React 19 and Tailwind 4 | 3010 |
| `packages/db` | Prisma ORM 8 contract, migrations and seed for PostgreSQL 18 | — |
| `packages/shared` | Types, schemas and logic shared between backend and portal | — |
| `packages/design` | Design tokens in light and dark mode | — |
| `packages/eslint-rules` | ESLint rules that enforce the repo's architecture | — |
| `packages/rules-cli` | CLI for the business rules registry in `docs/business-rules/` | — |

## Local development

Requires Bun 1.5 and Docker or Podman for PostgreSQL. `bun run formal:check` also needs Java 11 or newer and
[elan](https://github.com/leanprover/elan) (see `formal/README.md`).

```bash
bun install
cp .env.example .env
docker compose up -d postgres
cd packages/db && bun run db:migrate:deploy && bun run db:seed && cd ../..
bun run dev
```

`bun run dev` starts the backend and the portal; no other process is needed.

The seed creates three users, `admin@example.com`, `worker@example.com` and `client@example.com`, with the password defined in `packages/db/prisma/seed/users.seed.ts`.

## Commands

```bash
bun run dev          # backend and portal in watch mode
bun run check        # format, lint and types for the whole monorepo, about 10 seconds (bun check and bun lint)
bun run test:ramless  # tests for all workspaces, one at a time, for low-memory machines
                     # or per workspace: `bun run test` in apps/backend or apps/portal, `bun test` in packages/shared
bun run formal:check # TLA+ and Lean models of the risky parts (formal/)
bun run rules:query  # query the business rules
```

The backend integration tests run about a third faster against a throwaway PostgreSQL that skips disk flushes:

```bash
eval "$(bash docker/db/start-test-database.sh)"   # prints TEST_DATABASE_URL and TEST_DATABASE_ADMIN_URL
cd apps/backend && bun run test
```

## With Docker

`docker-compose.yml` starts PostgreSQL, the migrations (once), the backend and the portal.

There is no open sign-up. On a fresh install, the first administrator is created once from the server, and afterwards administrators create accounts from "Users":

```bash
read -rs PASSWORD && printf '%s' "$PASSWORD" | docker compose exec -T backend \
  bun run admin:create --email you@example.com --name "Your Name"; unset PASSWORD
```

## Documentation

- `AGENTS.md`, at the root and in each app: the engineering conventions, for people and agents.
- `docs/architecture/adr/`: the architecture decisions and why they were made.
- `docs/business-rules/`: the business rules, versioned and queryable with `bun run rules:query`.
- `docs/scope/`: the current scope and what is left out.
