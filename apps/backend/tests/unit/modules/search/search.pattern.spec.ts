import { describe, expect, test as it } from 'bun:test';
import { buildSearchInsideWordPattern } from '@/modules/search/utils/search.pattern.utils';

describe('buildSearchInsideWordPattern', () => {
  it('looks for what was searched anywhere in the text', () => {
    expect(buildSearchInsideWordPattern('safe')).toBe('%safe%');
  });

  it('takes the wildcards of a pattern as the plain signs they are', () => {
    expect(buildSearchInsideWordPattern('100%')).toBe('%100\\%%');
    expect(buildSearchInsideWordPattern('mi_tabla')).toBe('%mi\\_tabla%');
    expect(buildSearchInsideWordPattern('a\\b')).toBe('%a\\\\b%');
  });

  it('does not look inside words for fewer than three letters', () => {
    expect(buildSearchInsideWordPattern('de')).toBeNull();
    expect(buildSearchInsideWordPattern('  de  ')).toBeNull();
  });
});
