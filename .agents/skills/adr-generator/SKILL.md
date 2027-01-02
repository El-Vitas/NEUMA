---
name: adr-generator
description: Use this skill WHENEVER the user asks to create, draft, or analyze an ADR (Architecture Decision Record), or when you detect a significant decision involving trade-offs between competing priorities. Trigger on choosing a database or caching strategy, sync vs async processing, communication patterns, authentication strategies, technology adoptions (framework, library, runtime, major version), or architectural patterns. Also when the user asks "should I ADR this?". It ONLY suggests ADRs, never creates them unasked, and separates genuine architectural decisions from routine work. Do NOT trigger for adding a field, indexes or query tuning, refactors without architectural impact, bug fixes, routine dependency updates, or style changes.
---

# ADR Generator (Architecture Decision Records)

Suggest an ADR for a significant decision. **Never create one without being asked.**

## In this repo

- ADRs live in `docs/architecture/adr/`, numbered after the highest one there (`ls docs/architecture/adr`).
- The file name is English kebab case (`033-cache-queries-per-session.md`); the title and the body are in English,
  written by the `vitas-writing` rules (`# 033: Queries are cached per session`).
- The header carries `**Status:**` and `**Date:**`, plus `**Supersedes:**`, `**Superseded by:**`, `**Depends on:**` or
  `**Related:**` when they apply. Read the latest ADR before writing one and match it.
- Superseding an ADR edits the old one too: its status becomes `Superseded` with `**Superseded by:** NNN` and a short
  reason. The old file is never deleted.

## When It Is One

Suggest an ADR only when all three are true:

1. It affects the structure of the system or several areas of it.
2. There are valid alternatives with different trade-offs, and reversing the choice is expensive.
3. Someone will need to know why in six months.

When in doubt, do not suggest it. Adding a field or an index, a refactor, a bug fix, a dependency update or a style
change is not an ADR. When the user asks about one of those, say it does not need an ADR and why, in two lines.

## How to Suggest It

Say what was decided, the alternatives, what each one gains and loses, and who it affects. Then ask one question:
"Do you want me to write the ADR? yes / no".

## Sections

| Section | What goes in it |
| --- | --- |
| Context | What forced the decision: rules, constraints, facts measured |
| Alternatives Considered | Each option with what it gains and what it gives up |
| Decision | What will be done and why, stated without hedging |
| Consequences | Good and bad, including what becomes harder |
