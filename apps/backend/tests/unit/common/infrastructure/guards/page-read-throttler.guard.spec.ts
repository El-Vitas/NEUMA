import { describe, expect, it } from 'bun:test';
import type { NodeRequest } from '@nestjs/platform-node';
import { PageReadThrottlerGuard } from '../../../../../src/common/infrastructure/guards/page-read-throttler.guard';
import type { RequestUser } from '../../../../../src/common/types/auth.types';

class GuardUnderTest extends PageReadThrottlerGuard {
  askTracker(request: NodeRequest & { user?: RequestUser }): Promise<string> {
    return this.getTracker(request);
  }
}

const guard = Object.create(GuardUnderTest.prototype) as GuardUnderTest;

const requestFrom = (userId: null | string, ip: string): NodeRequest & { user?: RequestUser } =>
  ({
    ip,
    ...(userId === null
      ? {}
      : { user: { data: null, payload: { email: 'quien@ejemplo.com', name: 'Quien', role: 'ADMIN', sub: userId } } }),
  }) as NodeRequest & { user?: RequestUser };

describe('page reads throttling', () => {
  it('counts reads against whoever asked, and two people behind one address apart', async () => {
    const [one, other] = await Promise.all([
      guard.askTracker(requestFrom('person-1', '10.0.0.1')),
      guard.askTracker(requestFrom('person-2', '10.0.0.1')),
    ]);

    expect(one).toBe('person-1');
    expect(other).toBe('person-2');
  });

  it('falls back to the address when nobody is signed in', async () => {
    expect(await guard.askTracker(requestFrom(null, '10.0.0.9'))).toBe('10.0.0.9');
  });
});
