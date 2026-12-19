import type { NodeRequest } from '@nestjs/platform-node';

import { UNKNOWN_CLIENT_ADDRESS } from '../constants/http.constants';

/** The trusted forwarded address when there is one; a request whose socket is already gone still gets a bucket. */
export const readClientAddress = (request: Pick<NodeRequest, 'ip' | 'socket'>): string =>
  request.ip ?? request.socket.remoteAddress ?? UNKNOWN_CLIENT_ADDRESS;
