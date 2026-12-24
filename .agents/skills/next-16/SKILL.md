---
name: next-16
description: 'Next.js 16 App Router with Cache Components, as this repo uses it. Trigger: when working with pages, layouts, proxy.ts, route handlers, metadata, async Request APIs (params/cookies), the `use cache` directive, cacheLife/cacheTag/updateTag, connection(), instant, server actions, NEXT_PUBLIC variables, or prerender errors such as blocking-prerender-current-time.'
metadata:
  version: '2.0'
  scope: [apps/portal]
  auto_invoke: 'App Router / Cache Components / Server Actions'
---

# Next.js 16

The installed docs are the source of truth: `apps/portal/node_modules/next/dist/docs/`. Read the page for the API
you are about to use; this version renamed and changed APIs your training data may not know.

The portal runs with `cacheComponents: true` (`apps/portal/next.config.ts`). Most of what follows is a consequence
of that flag. `apps/portal/AGENTS.md` has the repo's conventions (`withQuery`, `withAction`, modules); this skill
explains the framework behavior behind them.

## File conventions

```
app/[locale]/
├── layout.tsx       # default export allowed (routing file)
├── page.tsx
├── loading.tsx      # Suspense boundary
├── error.tsx        # Client Component
└── not-found.tsx
app/api/**/route.ts  # route handlers
proxy.ts             # was middleware.ts; the export is `proxy`, not `middleware`
```

`middleware.ts` is deprecated in Next 16 and renamed to `proxy.ts` (`docs/app/api-reference/file-conventions/proxy.md`).

```typescript
export const proxy = async (request: NextRequest): Promise<NextResponse> => { /* ... */ };
export const config = { matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'] };
```

## Async Request APIs

`params`, `searchParams`, `cookies()` and `headers()` are promises. Await them, also in `generateMetadata`.

```typescript
interface IProps {
  readonly params: Promise<{ readonly spaceId: string }>;
}

const Page = async ({ params }: IProps) => {
  const { spaceId } = await params;
  // ...
};
```

Independent reads run together with `Promise.all`. A slow part goes inside its own `<Suspense>` so the rest of the page
does not wait for it.

## Cache Components

### `'use cache'` takes no cookies

A cached function cannot read `cookies()` or `headers()`. Read the cookie outside and pass the value in: every
argument is part of the cache key, so each session gets its own entry.

```typescript
export const getFavoritePages = async (): Promise<Result<readonly FavoritePage[], Error>> =>
  withQuery({ op: 'getFavoritePages' }, (accessToken) => getFavoritePagesCached(accessToken));

const getFavoritePagesCached = async (accessToken: string): Promise<readonly FavoritePage[]> => {
  'use cache';
  cacheLife('seconds');
  cacheTag(FAVORITES_CACHE_TAG);

  const response = await apiRequest<unknown>(FAVORITE_API_ROUTES.list, accessToken);
  return favoritePagesListSchema.parse(response);
};
```

An action that changes the data calls `updateTag(FAVORITES_CACHE_TAG)`.

### An error thrown inside the cache loses its type

In production only a digest crosses the `'use cache'` boundary: `error instanceof ApiError` and `error.status` are
gone. Never decide anything from the type of an error a cached function threw. To know whether a failure was an
expired session, ask the API again outside the cache (`isSessionRejected` in `shared/lib/api-server.ts`).

### The wall clock needs a request

While Next prerenders, `new Date()`, `Date.now()`, `Math.random()` and `crypto.randomUUID()` raise
`blocking-prerender-current-time` (or `-random`, `-crypto`). Development also runs this validation on pages that are
rendered per request, so it shows up as an error in the dev overlay and the server log.

- A log line carries the wall-clock time. Code that logs while a page renders awaits `connection()` (from
  `next/server`) first. `withQuery` does.
- `performance.now()` is exempt: use it for durations.
- `cookies()` alone does not unlock the clock; `connection()` does.

### `instant`

`export const instant = false` on a page that depends on the session or the query string: it opts the segment out of
instant-navigation validation (`docs/app/api-reference/file-conventions/route-segment-config/instant.md`).

## Redirects and `notFound` are thrown

`redirect()`, `notFound()` and the end of a prerender work by throwing. A `catch` that wraps them must call
`unstable_rethrow(error)` first, or it logs Next's own control flow as a failure and swallows the redirect.

```typescript
try {
  return Result.ok(await fn(accessToken));
} catch (error) {
  unstable_rethrow(error);
  // only real failures reach this line
}
```

With next-intl, redirect with `redirect({ href, locale: await getLocale() })` from `@/i18n/navigation`.

## Server actions

- An action is a public HTTP endpoint. Anyone can post to it, so its input is validated with Zod and the backend
  authorizes the caller by the session token `apiServer` sends; the page that rendered the button proves nothing.
- Actions use `actionClient` from `lib/safe-action.ts` with a Zod `inputSchema`, and run inside `withAction`. A client
  component calls them through `callAction` and reads the result with `isActionSuccess`
  (`modules/spaces/components/spaces.create.form.tsx`).

## Work after the response

`after()` from `next/server` runs a callback once the response has been sent. Use it for work the reader should not
wait for; whatever must not be lost belongs in the backend.

## Public environment variables

Next inlines `process.env.NEXT_PUBLIC_X` only when it is written out by its full name. A spread or a computed key
leaves it `undefined` in the browser. It is fixed when the image is built.

## Running

A dev server that serves old code after a package changed (for example `packages/shared`) is restarted, and the
package rebuilt, before investigating anything else.
