import { describe, expect, it } from 'bun:test';
import { UNKNOWN_CLIENT_ADDRESS } from '../../../../src/common/constants/http.constants';
import { readClientAddress } from '../../../../src/common/utils/request-address.utils';

const requestWith = (ip: string | undefined, remoteAddress: string | undefined) =>
  ({ ip, socket: { remoteAddress } }) as Parameters<typeof readClientAddress>[0];

describe('readClientAddress', () => {
  it('uses the address the adapter resolved, which honors the trusted proxies', () => {
    expect(readClientAddress(requestWith('203.0.113.7', '10.0.0.1'))).toBe('203.0.113.7');
  });

  it('falls back to the socket when the adapter resolved none', () => {
    expect(readClientAddress(requestWith(undefined, '10.0.0.1'))).toBe('10.0.0.1');
  });

  it('still gives a bucket to a request whose socket is already gone', () => {
    expect(readClientAddress(requestWith(undefined, undefined))).toBe(UNKNOWN_CLIENT_ADDRESS);
  });
});
