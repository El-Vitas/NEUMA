# 031: Run NestJS on its own Node adapter, without Fastify

**Status:** Accepted. Supersedes [002](002-migrate-backend-http-adapter-express-to-fastify.md).

## Context

The backend ran on `@nestjs/platform-fastify` ([002]). NestJS 12.3 added `@nestjs/platform-node`, an adapter built on `node:http` with no framework underneath. Its documentation recommends it as the fastest of the three adapters (about 50% more requests per second than Express and about 5% more than Fastify, measured on Node 24). Bun implements `node:http`, so the adapter also runs on Bun.

We measured it on Bun 1.5.0 with a minimal Nest app and `ab` (100 connections, keep-alive): GET `/item/:id` 47.3k requests per second on the Node adapter against 46.3k on Fastify and 42.5k on Express; POST with a JSON body 45.4k against 43.7k and 31.4k. The load tool was the limit, so the gap to Fastify is small and the gap to Express is the clear one.

## Alternatives Considered

- **Keep Fastify.** PRO: nothing to migrate. CON: an extra framework and four plugins (`@fastify/cors`, `@fastify/multipart`, `@fastify/websocket`, `fastify`) between Nest and `node:http`, for no capability the Node adapter lacks.
- **A third-party Nest adapter on `Bun.serve`.** PRO: could skip `node:http`. CON: not maintained by the Nest team, and we found no published comparison showing it beats the Node adapter.
- **Node adapter (chosen).** PRO: one dependency owned by the Nest team, the least memory and CPU of the options we measured, Express-style `request` and `response` helpers. CON: no HTTP/2 yet.

## Decision

We run NestJS on **`NodeAdapter`** (`@nestjs/platform-node`), on the Bun runtime. What each Fastify piece became:

- **Uploads:** `FileInterceptor` of the adapter (multer) instead of `@fastify/multipart`; a thin `UploadFileInterceptor` keeps the messages and status codes uploads always returned.
- **Live channel:** `ws` attached to the HTTP server's `upgrade` event, instead of `@fastify/websocket`.
- **Body limits:** two JSON parsers, the MCP route alone with the large limit for a file in base64, plus the early refusal for callers without a token.
- **Proxies, CORS, shutdown:** `trustProxy` option of the adapter, `enableCors`, and `forceCloseConnections`.
- **MCP responses:** the web `Response` is streamed to the `ServerResponse` by `sendWebResponse`.

## Consequences

- Positive: fewer dependencies (`fastify` and its three plugins are gone), a smaller attack surface, and the adapter the Nest team recommends.
- Negative: no HTTP/2 on the API port. A reverse proxy in front of the API can still speak it to clients.
- Negative: the adapter is new (12.3); the live channel and the uploads are now our own code on top of `ws` and multer.
