import type { IncomingMessage } from 'node:http';
import type { NestNodeApplication, NodeRequest, NodeResponse } from '@nestjs/platform-node';
import { looksLikeAccessTokenSecret } from '../../modules/access-tokens/utils/access-token.utils';
import { MCP_HTTP_PATH } from '../../modules/mcp/constants/mcp.constants';
import { MCP_REQUEST_BODY_LIMIT_BYTES } from '../../modules/mcp/constants/mcp.limits.constants';
import { isBodyTooLargeForCaller } from '../../modules/mcp/utils/mcp.request-size.utils';
import {
  HTTP_JSON_BODY_LIMIT_BYTES,
  HTTP_JSON_CONTENT_TYPE,
  HTTP_STATUS_PAYLOAD_TOO_LARGE,
} from '../constants/http.constants';
import { readBearerToken } from '../utils/auth.utils';
import { readPathWithoutQuery } from '../utils/request-path.utils';

const isMcpRequest = (request: IncomingMessage): boolean => readPathWithoutQuery(request.url) === MCP_HTTP_PATH;

const isJsonRequest = (request: IncomingMessage): boolean =>
  HTTP_JSON_CONTENT_TYPE.test(request.headers['content-type'] ?? '');

/** Refuses an oversized body before it is read, by what the caller declares and the kind of caller it is. */
const refuseOversizedMcpBody = (request: NodeRequest, response: NodeResponse, next: () => void): void => {
  if (!isMcpRequest(request)) {
    next();
    return;
  }
  const token = readBearerToken(request.headers.authorization);
  const isTooLarge = isBodyTooLargeForCaller({
    contentLength: request.headers['content-length'],
    hasTokenShape: token !== undefined && looksLikeAccessTokenSecret(token),
  });
  if (!isTooLarge) {
    next();
    return;
  }
  response.status(HTTP_STATUS_PAYLOAD_TOO_LARGE).end();
};

/** The MCP route takes a file in base64, so it alone gets the large limit; every other route keeps the small one. */
export const configureHttpBodyLimits = (app: NestNodeApplication): void => {
  app.use(refuseOversizedMcpBody);
  app.useBodyParser('json', {
    limit: HTTP_JSON_BODY_LIMIT_BYTES,
    type: (request) => isJsonRequest(request) && !isMcpRequest(request),
  });
  app.useBodyParser('json', {
    limit: MCP_REQUEST_BODY_LIMIT_BYTES,
    type: (request) => isJsonRequest(request) && isMcpRequest(request),
  });
};
