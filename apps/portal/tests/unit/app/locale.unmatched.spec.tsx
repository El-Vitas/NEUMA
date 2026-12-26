import { describe, expect, it, mock } from 'bun:test';

mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
}));

const { default: UnmatchedPage } = await import('@/app/[locale]/[...unmatched]/page');

describe('an address that matches no route', () => {
  it('is answered by the not-found page of its language', () => {
    expect(() => UnmatchedPage()).toThrow('not found');
  });
});
