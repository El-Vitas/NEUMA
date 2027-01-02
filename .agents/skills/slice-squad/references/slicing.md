# How to cut slices

A slice is a **vertical** unit of work: it cuts through whatever layers it needs (schema → server action → UI) to deliver one independent piece, and it owns a set of files no other slice touches.

## The independence test
Before dispatching, every slice must pass all three:
1. **Disjoint files** — its file scope shares no file with any other slice's scope.
2. **No runtime handoff mid-flight** — it doesn't need another slice's *new* code to exist while it runs. (Depending on code that already exists on disk is fine.)
3. **Independently reviewable** — you could evaluate whether it's correct without looking at the other slices.

If a slice fails any of these, re-cut, merge it with the slice it's coupled to, or pull the shared part into a foundation step you do first (see SKILL.md "When slices won't separate").

## Good cuts (usually independent)
- **By feature / entity** — "users CRUD" vs "invoices CRUD" vs "reports". Each has its own routes, components, actions, files.
- **By route / page** — one slice per page or per top-level screen.
- **By endpoint / resource** — one slice per API resource.
- **By independent integration** — "add the WhatsApp client" vs "add the email templates".

## Bad cuts (coupled — avoid)
- **By layer** — "all the types" / "all the server actions" / "all the UI" as separate slices. These all edit shared files and depend on each other. This is horizontal, not vertical.
- **Anything that funnels through one shared file** — a central registry, a single schema definition, a barrel/index re-export, a shared config. If every slice must edit it, it's a shared foundation → have one subagent build it first and verify it, then fan out.

## Handling shared foundations
When slices genuinely need a common piece (a Prisma model everyone uses, a shared type, a route registry):
1. Dispatch one subagent to build that shared piece **before** the fan-out, and verify it as usual.
2. Then give each slice a scope that only *reads/imports* the shared piece and writes its own new files.
This keeps the parallel work disjoint while the common ground is already settled.

## Sizing
- Prefer the **fewest** slices that are still independent. 3 clean slices beat 5 contrived ones.
- A slice should be a meaningful chunk (a feature), not a single trivial file — the review overhead per slice isn't worth micro-slices.
- Hard ceiling: **5**. If you're tempted to go higher, do a second round after the first batch is verified.
