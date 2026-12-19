import type { AuthInfo } from '@modelcontextprotocol/server';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import {
  MCP_ACCESS_TOKEN_CLIENT_ID,
  MCP_DEFAULT_HTTP_METHOD,
  MCP_WEB_REQUEST_ORIGIN,
} from '../constants/mcp.constants';
import { mcpPrincipalSchema } from '../schemas/mcp.principal.schemas';
import type { McpPrincipal } from '../types/mcp.types';

/** The secret is not carried: receivers only need to know on whose behalf they act. */
export const toMcpAuthInfo = (principal: McpPrincipal): AuthInfo => ({
  clientId: MCP_ACCESS_TOKEN_CLIENT_ID,
  extra: { ...principal },
  scopes: [],
  token: '',
});

export const readMcpPrincipal = (authInfo: AuthInfo | undefined): McpPrincipal | null => {
  const parsed = mcpPrincipalSchema.safeParse(authInfo?.extra);
  return parsed.success ? parsed.data : null;
};

const toWebHeaders = (request: NodeRequest): Headers => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === 'string') headers.set(name, value);
    if (Array.isArray(value)) for (const one of value) headers.append(name, one);
  }
  return headers;
};

/** Fixed origin: `Host` is caller-controlled and a malformed one must not break the request. */
export const toWebRequest = (request: NodeRequest): Request =>
  new Request(new URL(request.url ?? '/', MCP_WEB_REQUEST_ORIGIN), {
    headers: toWebHeaders(request),
    method: request.method ?? MCP_DEFAULT_HTTP_METHOD,
  });

const writeChunk = (reply: NodeResponse, chunk: Uint8Array): Promise<void> =>
  new Promise((resolve, reject) => {
    reply.write(chunk, (error) => {
      if (error === null || error === undefined) resolve();
      else reject(error);
    });
  });

/** Streams a web Response without buffering it, and stops reading if the caller leaves. */
export const sendWebResponse = async (reply: NodeResponse, response: Response): Promise<void> => {
  reply.status(response.status);
  for (const [name, value] of response.headers) {
    if (name !== 'set-cookie') reply.setHeader(name, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length > 0) reply.setHeader('set-cookie', cookies);
  if (response.body === null) {
    reply.end();
    return;
  }
  const reader = response.body.getReader();
  reply.once('close', () => {
    void reader.cancel();
  });
  try {
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      if (reply.destroyed) return;
      await writeChunk(reply, part.value);
    }
    reply.end();
  } catch {
    reply.destroy();
  }
};
