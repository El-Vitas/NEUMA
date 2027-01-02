# Changelog

Versions follow [semantic versioning](https://semver.org/). The rules for choosing a number are in `AGENTS.md`.

## Unreleased

### Upgrading

- **Sign the database once.** Prisma ORM 8.0.1 asks for more capabilities than the release candidate that last signed
  it. Deploy the migrations as always, then run once from `packages/db`:
  `bunx prisma db sign --db <owner url> --no-advance-ref`. Until then `db:verify` fails with
  `CONTRACT.SIGNATURE_MISMATCH`. The tables and the data do not change, and a new database needs nothing.

### Changed

- Prisma ORM is 8.0.1, the stable release, instead of a release candidate. Writes to one row are `updateFirst` and
  `deleteFirst`.
- Mermaid is 13. Stored diagrams keep their source and are drawn with its new look: other colours, labels on arrows as
  tags, and a lighter ordinary layout for flowcharts (`layout: elk` still gives the previous one).
- Every other dependency is on its latest version too.
- The guides and skills for agents describe the code as it is: the cached queries and the action client of the portal,
  Bun test, Prisma ORM 8, the design tokens, the release flow through `develop`, and where the button that decides goes.
- The portal reads the language of a page from `next/root-params`, instead of the `setRequestLocale` that next-intl
  deprecated.
- Agents work a task the same way as in the project template: short questions, nothing committed without permission,
  review levels, an independent review, and skills for splitting work and recording decisions.

### Added

- Verified pages with approvers: a page with two or more approvers only changes through proposals, which people and
  agents write, discuss, approve and apply.
- Words selected in a protected page can be commented on; the page is not changed by it.
- Guides for agents: a page can be marked as a guide, and up to eight guides apply to a page, to a page and those below
  it, or to a whole space. Each space has an Agents section with its rules and guides, and agents can change both through
  the MCP.
- Guides are chosen from a search by name or summary. A chosen guide that is no longer available stays in the list, so
  it can be removed.

### Fixed

- Long titles are no longer cut off. The title of an open page takes as many lines as it needs, cards and lists break
  even a word with no spaces, the title column of a table can be wrapped, and where a title is still cut the whole of it
  shows on hover.
- The menu of a table column is no longer covered by the handle that resizes it.
- The panel that applies guides to a page no longer runs off the screen with its save button.
- The trail above a page cuts long names instead of scrolling sideways in a narrow panel.
- A page with no content of its own, such as one holding only a subpage, opens as an empty page instead of failing.
- A subpage with no title shows as untitled instead of an empty line.
- An address that does not exist is answered in the language of the address, not always in English.
- Two filter conditions with different dates on the same property are told apart.
- A rejected card move by date names the date instead of `[object Object]`.
- A proposal is applied with the files of its author, and can no longer attach a file of whoever applies it.
- The proposal editor draws collections, synced blocks and mentions, and an approval is held back when the title or
  the text on screen is no longer the page's.
- The backend can read the database signature it checks on first use, so it no longer logs a permission error.

- Formulas in the labels of a diagram are drawn; they came out blank.
- A diagram whose box shows an image from another server no longer asks that server for it.
- ZenUML diagrams, pie charts and coloured boxes can be read in dark mode.
- The account page shows the name, the email and the role on separate rows, so long values no longer run together.

### Removed

- `@mermaid-js/mermaid-zenuml`: Mermaid 13 draws ZenUML itself.
- HTML in the labels of a diagram, except line breaks, bold, italics, underline, strikethrough, subscript and
  superscript. The text inside any other tag stays.

## 1.1.1

### Added

- Property tests (`fast-check`) for the block permissions, the page block edits and the file byte ranges.
- A TLA+ model of restoring a version while the live save runs (`formal/`, `bun run formal:check`), checked in CI. It
  finds the 1.0.1 bug when the fix is off and passes with it.
- A Lean model of the block permissions, with proofs that hold for every viewer and every chain of blocks (a client
  never edits, the nearest block that declares decides). The tests compare `resolveBlockRole` with 798 cases the model
  prints.
- `docker/db/start-test-database.sh`: a throwaway PostgreSQL for the backend tests that runs the integration suite
  about a third faster. CI makes its test database fast the same way.

### Changed

- The backend tests hash passwords at the lowest bcrypt cost, since every seeded person costs a hash and a login. With
  the faster test database, the suite runs in about 2 minutes instead of 5.
- The formal models have their own workflow, which runs only when a model or the code it mirrors changes.
- CI tests a change once, in its pull request to `develop` or `main`, before it is merged. A push to `develop` runs only
  the quick check, and `main` has no run of its own because it holds what the release pull request already tested.
  Before, the same code was tested three times per release and a pull request to `develop` was not tested at all.
- The tests of `packages/shared` live in `tests/`, mirroring `src/`, as the repository rule asks; `dist/` no longer
  carries compiled tests.
- The backend runs on NestJS's own Node adapter instead of Fastify. Uploads, the live editing channel and the MCP
  route keep their behaviour; `fastify` and its three plugins left the dependencies.
- Bun is 1.5.0 in the repository, the images and CI.
- `bun run check` takes about 10 seconds instead of 43: types and lint run with `bun check` and `bun lint`.

### Removed

- `check:ramless`: the check no longer needs gigabytes, so it has no low-memory variant.

### Fixed

- Moving every block of a page to the start or the end of the same page no longer leaves an empty line behind.
- The page that is open lists its child pages in the sidebar as soon as it loads, without closing and reopening it
  (#53).

## 1.1.0

### Added

- Agents can give a page one of Neuma's own symbols, with a colour, and not only an emoji (#50).

### Changed

- Selecting several pages starts from the menu of a space or of a page. The fixed "Select pages" row left the sidebar
  (#52).

### Fixed

- The sidebar draws a page to the right of its parent, and siblings line up whether or not they have pages inside (#51).
- A mention or a subpage block shows the icon of the page, symbols included, and an emoji no longer covers the title
  (#45, #46, #49).
- A collection table names its first column as the collection does, gives it the leftover width, and no longer draws a
  long row title over the next column (#43, #44).
- Blocks written by an agent on an empty page take the place of its empty line (#47).
- Diagrams draw every product logo, and the icons of flowchart nodes (#48).

### Removed

- `@mermaid-js/layout-elk`: Mermaid 12 includes it, and the copy drew nodes without their icons.

## 1.0.1

### Fixed

- Restoring a page version could erase the version with the latest writing when the live save ran in the middle of it.

## 1.0.0

First numbered release.

### Upgrading an existing installation

A database migrated before this release needs one signature step before the deploy. Back it up and follow
"Applying migrations" in `packages/db/AGENTS.md`.

### Changed

- Next.js 16.5.2 and NestJS 12, which close the open security alerts on `next` and `fastify`.
- Prisma 8.0.0-rc.43. A new migration adds check constraints so text lists cannot hold nulls.
- Bun 1.4.5, Biome 2.6, typescript-eslint 8.76 and prosemirror-view 1.44.4.
