import { describe, expect, it, mock } from 'bun:test';

interface RequestConfigInput {
  readonly locale?: string;
}

interface RequestConfig {
  readonly locale: string;
  readonly messages: unknown;
}

let segment = 'en';
const readSegment = mock(async (): Promise<string> => segment);

mock.module('next/root-params', () => ({ locale: readSegment }));
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
}));
type CreateRequestConfig = (input: RequestConfigInput) => Promise<RequestConfig>;

const registered: CreateRequestConfig[] = [];

mock.module('next-intl/server', () => ({
  getRequestConfig: (create: CreateRequestConfig) => {
    registered.push(create);
    return create;
  },
}));

await import('@/i18n/request');

const readConfig: CreateRequestConfig = async (input) => {
  const [create] = registered;
  if (create === undefined) throw new Error('The request configuration was not registered');
  return create(input);
};

describe('the locale of a request', () => {
  it('is the one in the address', async () => {
    segment = 'es';

    expect((await readConfig({})).locale).toBe('es');
  });

  it('is the one the caller names, without reading the address', async () => {
    readSegment.mockClear();

    expect((await readConfig({ locale: 'es' })).locale).toBe('es');
    expect(readSegment).not.toHaveBeenCalled();
  });

  it('is not found when the address names a language there is none of', async () => {
    segment = 'fr';

    expect(readConfig({})).rejects.toThrow('not found');
  });
});
