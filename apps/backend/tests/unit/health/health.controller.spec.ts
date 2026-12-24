import { describe, expect, test as it } from 'bun:test';
import { ServiceUnavailableException } from '@nestjs/common';
import { HEALTH_READINESS_TIMEOUT_MS } from '../../../src/common/constants/health.constants';
import type { DatabaseHealthCheck } from '../../../src/common/types/health.types';
import { HealthController } from '../../../src/health/health.controller';

const databaseThatIs = (reachable: boolean, seenTimeouts: number[] = []): DatabaseHealthCheck => ({
  isReachable: (timeoutMs: number) => {
    seenTimeouts.push(timeoutMs);
    return Promise.resolve(reachable);
  },
});

describe('HealthController', () => {
  it('liveness answers without asking the database', () => {
    const seenTimeouts: number[] = [];
    const controller = new HealthController(databaseThatIs(false, seenTimeouts));

    expect(controller.check()).toEqual({ status: 'ok' });
    expect(seenTimeouts).toEqual([]);
  });

  it('readiness answers ok when the database replies within the timeout', async () => {
    const seenTimeouts: number[] = [];
    const controller = new HealthController(databaseThatIs(true, seenTimeouts));

    expect(await controller.ready()).toEqual({ status: 'ok' });
    expect(seenTimeouts).toEqual([HEALTH_READINESS_TIMEOUT_MS]);
  });

  it('readiness answers 503 when the database is unreachable', async () => {
    const controller = new HealthController(databaseThatIs(false));

    await expect(controller.ready()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
