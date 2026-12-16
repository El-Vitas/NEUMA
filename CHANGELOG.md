# Changelog

Versions follow [semantic versioning](https://semver.org/). The rules for choosing a number are in `AGENTS.md`.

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
