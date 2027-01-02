# AGENTS.md

> Single source of truth for engineering standards across the entire monorepo.

Caution is preferred over speed. Clarity is preferred over cleverness. Simplicity is preferred over flexibility.

---

## Product Principle: Agent First

Neuma is **Neural Enterprise Unified Memory & Agents**: the company brain, designed for AI agents first and for people second. The portal exists and people use it, but the product is a memory that agents think with.

Agent first is a design stance, not a checklist. Do not stop at mirroring the portal for agents: invent what only makes sense for an agent — tools, algorithms, data structures, ranking, context assembly, change feeds, ways to remember and to act. Ask "what would make an agent excellent at its job here?", not only "can the agent also do what a person does?".

- **Agents can do everything.** What a person does in the portal, an agent can do too (today through the MCP). That is the floor, not the goal.
- **Built for how agents work.** Agents have a context budget, act in loops, need to cite, and must not guess. Give them precise, compact, citable context with stable ids and provenance; let them read and write at block level; make operations idempotent and previewable; tell them what changed since they last looked.
- **Same rules.** Agents get exactly the permissions of the person who owns their token. No agent bypass around validation, versions or audit.
- **Self-describing.** How an agent should use Neuma lives in Neuma itself (MCP instructions and tool descriptions), never in repository docs the agent does not read.

When a change makes the portal better and the agent experience worse, rethink it. Ideas waiting for their turn live in `docs/scope/agent-first-ideas.md`.

---

## Ask Before Assuming

Ask short questions, one at a time, that can be answered in a word, with the options in the question:
"Is this a mockup first? yes / no". Never a long questionnaire. The same goes for any doubt, before acting.

---

## Never on Your Own

Each of these needs the user to ask for it:

- **Commit.** No commit without permission, unless the user says to commit without asking. That covers the work it was
  said for, not later sessions.
- Push, open a pull request, merge or publish.
- Use real data, or paste it into a prompt. Invented data with the real structure.
- Change an acceptance criterion or a test that was already approved. If it looks wrong, say so.
- Start subagents without asking how many and which model.

---

## How a Task Is Worked

Follow this for every change without being asked. The skills hold the detail. Neuma has real users, so nothing here
is optional.

**Size it first, together with its review level:**

| Size | When | What it adds or skips |
| --- | --- | --- |
| Small | No business rule changes and no new screen | One task, no story, short step 2 |
| Normal | Fits in one story | Every step; a diagram if there is a flow |
| Large | Several stories | A diagram, an approved plan and a review of the whole at the end |

Say also whether it is a bug, a change or a question. A question is answered, not built.

**Before the first task of a story:** register its business rules (`business-rules`); write the story with its
acceptance criteria and split it into tasks of one day or less (`docs/templates/story.md`). A task is a whole
behaviour, never a layer. A person approves rules, criteria and split before any code.

**One task at a time, one branch and one pull request per task.** A task can start when it has a clear criterion, the
invented data to use is known and it fits in a day.

1. **Take** it: create the branch (`git-flow`) and say its size and review level.
2. **Understand:** read its rules, criteria and the code; restate it and ask what is unclear.
3. **Plan**, only on level A or large work: files, order and how it will be proven. Wait for approval. A choice between
   architectures is an ADR (`adr-generator`).
4. **Test first** (`software-testing-best-practices`; `formal-models` when order of events or permissions matter). Show
   it failing.
5. **Write** the minimum that passes, following `vitas-guidelines` and the skills of the stack.
6. **Check:** format, check and tests, then run the app and go through the flow (`verify`), including errors and
   permissions.
7. **Independent review** (`independent-review`), by a session or agent that did not write it. If the checks fail three
   times, a person looks at it. When the user is not there to allow a subagent or open a new session, the review stays
   pending and the report says so.
8. **Evidence:** when a screen changes, captures of the start, the action and the result.
9. **Pull request** (`git-flow`). Commit and push only when asked. It is done when the checks of the repository pass
   and whoever the level names has read it.

**When a task is stuck:**

| Cause | What to do |
| --- | --- |
| Something is missing from the user | Ask in writing, note it and go on with another story |
| It is bigger than it looked | Split it before going on |
| A criterion is wrong or unclear | Settle it with whoever approved it, before writing code |
| The checks fail three times | Stop and hand it to a person |

**Who does the work:**

| Mode | When |
| --- | --- |
| **One agent** | The normal case. Always on level A, and when the parts share files |
| **Orchestrator** (`slice-squad`) | Two to five parts of one task with no common files, each bigger than explaining it. Never on level A. Ask which model first |
| **Worktree** | A task is interrupted, two unrelated tasks run at once, or two solutions are tried |

Related tasks go one after another, each branch starting from the previous one (stacked pull requests).

---

## Review Levels

Every change has a level. Say it before starting and write it in the pull request. The change sets the level, not who
made it. When in doubt, go up a level.

| Level | What it touches | Who checks |
| --- | --- | --- |
| **A** | Access, permissions, tokens, sessions, stored data, versions, migrations, the live channel, integrations and business rules | Full verification, and a person reads the code |
| **B** | Screens, MCP tools that only read, and common features | Tests, and a person reviews the evidence |
| **C** | Text, colors and documentation | Automated checks |

A level A change, or a large one, needs an approved plan before any code.

---

## Setup Commands

- Install dependencies: `bun install`
- Run check (format + lint + typecheck): `bun run check` (per-app) or `turbo run check` (root)

---

## Dependencies

**Never modify `package.json` directly.** Use the Bun CLI:

```
bun add <package>
bun add -d <package>
bun remove <package>
bun update <package>
```

No silent dependency changes.

---

## Engineering Philosophy

### Think Before Writing

State assumptions explicitly. If unclear, stop and ask. If multiple interpretations exist, list them. Push back against overcomplication. Prefer the simplest correct solution.

**Don't get stuck.** If you don't understand the request, ask. Never force a misinterpretation.

**Confirm before acting.** Before writing code or making changes, restate what you understood and wait for confirmation. Example: *"Ok, from what I understood you want..."*

### Minimalism Over Engineering

Write the minimum code required. No speculative abstractions, no "future proofing", no over-configurable systems, no premature optimization.

### Surgical Changes Only

Modify only what is required. Do not refactor unrelated code. Do not reformat surrounding code. Match existing style exactly. Remove only unused code introduced by your change.

---

## TypeScript Discipline

- Strict mode assumed.
- No `any`. No `as unknown as`. No blind casting.
- No non-null assertions unless provably safe.
- No leaking internal types across modules.
- Explicit return types on exported functions.
- Model domain concepts, not just shapes.

---

## Imports Policy

- All imports static and top-level.
- No `await import()` inside functions. No `try/catch` around imports.
- No deep relative imports that break module boundaries.
- No circular dependencies.
- No barrel `index.ts` files unless the folder exposes a clear public API that justifies the barrel.

---

## Exports

- **Named exports always.** `export const` over `export default`.
- Default exports only for Next.js routing files: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- Default exports rename silently and break refactoring tools.

---

## Naming

- All code identifiers in English — functions, variables, types, constants, filenames.
- No abbreviations.
- No generic names (`data`, `value`, `obj`, `tmp`).
- Functions describe behavior. Variables describe meaning.
- Booleans read like predicates (`isActive`, `hasAccess`).

---

## File Organization

One concern per file. File names describe what they contain.

### Module Structure

```
<module>/
├── types/          # Interfaces, types, enums
├── constants/      # Constants, magic strings, option arrays
└── lib/            # Pure utility/helper functions
```

Each module owns its types, constants, and utilities. Code shared by 2+ apps or packages
goes in `packages/shared/`. Code shared within a single app goes in that app's `shared/`
or `common/` directory.

### Naming Convention

Dot-separated. No kebab-case. Names read left to right: broader → narrower.

**Pattern:** `{domain}.{descriptor}.{suffix}`

| Type | Pattern | Examples |
|---|---|---|
| Types | `{domain}.types.ts` | `user.types.ts`, `auth.types.ts` |
| Constants | `{domain}.constants.ts` | `product.constants.ts`, `order.constants.ts` |
| Utilities | `{domain}.lib.ts` | `auth.lib.ts`, `client.lib.ts` |

App-specific conventions (components, DTOs, views, etc.) are defined in each app's
`AGENTS.md`.

---

## Functions

- **Arrow functions with `const` only.** Never the `function` keyword. `const fn = () => { ... }` over `function fn() { ... }`.
- One responsibility only.
- No hidden side effects.
- No more than 2 indentation levels.
- Early returns over nested branches.
- **Section comments are a symptom of missing extraction.** If you need `// validation`, `// step 1`, or `// build result` inside a function body, that section must become a named function instead. The comment disappears.
- **Tell, Don't Ask.** Callers ask with a named predicate or operation (`canEditOrder(user, order)`), instead of reaching into internals to apply the logic themselves.

---

## Control Flow

- Prefer `switch` over long `if/else` chains.
- No complex boolean expressions inline — extract them.
- Avoid flag parameters that change behavior drastically.

---

## Error Handling

- **Result pattern first.** Use `Result<T, E>` as the default. Business logic never throws.
- `try/catch` only at infrastructure boundaries (HTTP, DB, external APIs) to convert technical exceptions into `Result`.
- Never swallow errors. Never throw generic `Error` without context.
- A function either returns `Result<T, E>` or throws a technical exception, never both for the same failure mode.

---

## Logging

- **Pino everywhere.** Same logger in all apps. JSON in production, `pino-pretty` in development.
- **Uniform format.** All apps produce identical JSON so cloud logging indexes them together.
- **Chilean timezone.** All timestamps in `America/Santiago`. Format: `DD/MM/YYYY HH:MM:ss`.
- **Log levels by name in UPPERCASE.** `INFO`, `WARN`, `ERROR`, `DEBUG`. Never numeric Pino levels.
- **Stack trace on errors.** Every `ERROR` level log includes the full stack trace. No PII in traces (emails, tokens, secrets).
- **File reference.** Every log includes the file and line that emitted it.
- **No PII in logs.** No emails, passwords, tokens, API keys, personal data. Obfuscate or omit.
- **Never `console.log`.** All logs go through Pino.

---

## Comments

**No inline comments explaining _what_ code does.** If explanation is required, refactor — extract function, rename variable, simplify logic.

Allowed:
- Docstrings on exported functions when necessary.
- Short explanation of architectural decisions.
- Public API documentation.

Comments explain **why**, not **what**. They are written in **English**, are short (one line by default, five at most), never tell history or process, and never carry secrets or personal data. The full rules live in `.agents/skills/code-comments/SKILL.md`, and `local/clean-comments` enforces what can be checked mechanically. This section overrides the "zero comments" default of `vitas-guidelines`.

---

## Modularity

- Each module has one clear purpose. Hides internals. Exposes minimal surface.
- No circular imports. No cross-module deep access. Depend on contracts, not concrete details.
- No reaching into other module internals.
- Cross-feature communication goes through services, not direct DB access.

---

## DRY

- **Search before writing.** Before creating any new helper, type, schema, or constant, check the codebase first — feature libs, shared libs, packages. Reuse over new code.
- Eliminate duplication.
- Extract shared logic only when duplication is real.
- Duplicate twice → consider refactor.
- Duplicate once → leave it.

---

## Anti-Patterns (Forbidden)

- Global mutable state
- Catch-all utility folders
- Boolean-driven behavior switching
- Silent fallback logic

---

## Async

- No floating promises. Always await or handle.
- No mixing `.then()` with `async/await`.
- Keep async boundaries clear.

---

## Testing

- **TDD always.** Write the test first, then implement.
- Tests live in `tests/`, mirroring `src/`.
- Test behavior, not implementation. Don't test private methods.
- Follow Arrange–Act–Assert.
- Tests must be deterministic.

---

## Verification Beyond Tests

- **Property tests first.** A pure function with a rule that must hold for many inputs gets a `fast-check` test in
  `tests/`, named `*.properties.test.ts` (shared) or `*.properties.spec.ts` (backend, portal).
- **Formal models for what tests cannot see.** When a change touches code where the order of events can lose data
  (versions, saves, restores, moves, sessions, tokens, the live channel), or a security rule that must hold for every
  input (block permissions), read `.agents/skills/formal-models/SKILL.md` and `formal/README.md`. Add or update the
  TLA+ or Lean model, and run `bun run formal:check`.
- **A fix for a race is not done without its model.** The model must find the bug with the fix off.
- **Run the change before saying it works.** `.agents/skills/verify/SKILL.md` lists the commands and the flows.

---

## Business Rules

- Business rules live in `docs/business-rules/` as YAML files (one per feature).
- To query rules: `bun run rules:query --feature FEA-XXX` or `--id BR-NNN` or `--scope cross-cutting`.
- To add/modify a rule: pipe YAML to `bun run rules:add` (auto-dumps to YAML files).
- Never edit YAML files directly if you're an AI — use `rules:add`. Humans can edit YAML directly.
- After humans edit YAML, run `bun run rules:build` to sync SQLite.
- To retire a rule, replace it: pass `supersedes: BR-NNN`. The old one is kept, marked and linked — history is never deleted.
- `bun run rules:delete --id BR-NNN` is only for a material mistake (wrong feature, duplicate, half-written), never to retire a rule that was thought through.

---

## Check Discipline

- `bun run check` must exit with **0 warnings and 0 errors** — both count.
- **No shortcuts.** Never add `// eslint-disable-next-line`, `// @ts-ignore`, `// @ts-expect-error`, or any suppression comment to make checks pass.
- **No rule tampering.** Never modify ESLint rules, TypeScript configs, or any config file to bypass a violation.
- **No silent fixes.** Never alter code to evade detection (e.g., renaming a constant to lowercase just to skip `screaming-snake-in-constants`). Every violation must be fixed properly according to the conventions.
- **When in doubt, ask.** If a rule blocks code that genuinely cannot be fixed while keeping correctness, stop and inform the user so they can decide how to proceed.

---

## Versioning

One version for the whole project, `MAJOR.MINOR.PATCH` (semantic versioning), the same in every `package.json` and in
`MCP_SERVER_INFO`.

- **MAJOR:** an upgrade needs a manual step or breaks the API, the MCP tools or stored data.
- **MINOR:** a new capability that upgrades on its own.
- **PATCH:** fixes and dependency upgrades that upgrade on their own.

A release: add its section to `CHANGELOG.md`, set the version with `bun pm pkg set version=X.Y.Z` in the root and every
workspace, update `MCP_SERVER_INFO`, merge `develop` into `main`, and tag that merge `vX.Y.Z`.

---

## PR Discipline

- Small, focused changes only.
- No drive-by refactors. No formatting-only commits.
- No dependency edits without explicit instruction.
- No mixing concerns in one PR.
- **Verify before finalizing.** Run `bun run format` and `bun run check` (per-app) or `turbo run format` && `turbo run check` (root) before committing or asking to commit.
- **Never commit without explicit user permission.** Wait for the user to say "commit" or "pr", or to say that you may
  commit without asking.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
