# Review checklist (detailed)

Apply **per slice** (step 4) and again **across all slices** (step 5). Always read the actual files — never grade from a subagent's summary. Report issues, then fix them before calling the work done.

## Correctness
- Does it do what the slice actually required? Compare against the goal, not the vibe.
- Edge cases: empty/null, large inputs, boundaries, concurrent calls.
- Error paths handled, not just the happy path.
- Typecheck / build / run it if the environment allows. Don't assume it compiles.

## Project guidelines (read `AGENTS.md` and the app's `AGENTS.md` first)
- Naming conventions (constants, functions, components).
- File naming (`{domain}.{descriptor}.{suffix}`), folder structure, module-based organization.
- Export style (named exports; default only for Next.js routing files).
- Identifiers in English; user-facing text per the project's audience.
- Uses the project's existing utilities/components instead of re-inventing them.

## Security
- Input validation at the boundary (schemas), output encoding.
- AuthN/AuthZ checks on every protected action/route — not just the UI.
- No injection (SQL/NoSQL/command), no unsafe deserialization, no `dangerouslySetInnerHTML` with untrusted data.
- No secrets in code/logs; least-privilege; no sensitive data leaked in errors.

## Optimization
- No N+1 queries; batch/select only needed fields; proper indexes assumed.
- No needless re-renders; stable keys; memoization only where it earns it.
- Caching/revalidation correct; no accidental waterfalls.
- No obvious wasted work (loops, repeated computation, oversized bundles/imports).

## UI/UX (if it touches the interface)
- Text contrast, touch targets, visible focus, semantic HTML, keyboard operability.
- Loading / empty / error states exist for every async action.
- Labels are real (not placeholder-only); button copy is verb+object.
- Color is never the only signal.

## Simplicity, DRY & consolidation
- No dead code, no over-engineering, no speculative abstraction.
- **Cross-slice duplication (final pass):** the same code, **constant, type/interface, Zod schema, variable, hook, or component** created independently by two+ slices. Keep one canonical version, delete the rest, update imports.
- **Duplicated logic, not just names:** the same check, guard, mapping, or transformation repeated across slices is duplication too — extract one shared helper and call it. **Consistent ≠ consolidated:** N identical-looking copies are still N copies. Don't report "no duplication" until you've looked for repeated *logic*, not just repeated declarations.
- **Over-modularization from the fan-out:** files that exist only because a slice was isolated — trivial one-export files, or several small files that clearly belong together. **Merge them.** The final structure should match the project's real granularity, not the accident of how you sliced the work.
- Consistent naming/patterns across slices (one name for one concept).

## Types & error handling
- No `any` / unchecked casts sneaking past the type system.
- Proper, consistent error shapes; no swallowed errors; no empty catch blocks.
- Nullability handled at the edges.

## Tests
- Present where the project expects them; cover the real behavior, not trivia.
- They actually run and pass.

## Integration (final pass only)
- Slice A's expectations match what slice B actually produced (names, signatures, shapes).
- Nothing references a thing another slice renamed or didn't create.
- The whole thing works end-to-end, not just each part in isolation.
