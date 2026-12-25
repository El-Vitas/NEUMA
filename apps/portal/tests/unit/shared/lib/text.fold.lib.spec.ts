import { describe, expect, it } from 'bun:test';
import { foldAccentsAndCase } from '@/shared/lib/text.fold.lib';

describe('foldAccentsAndCase', () => {
  it('reads past capitals and accents', () => {
    expect(foldAccentsAndCase('É')).toBe('e');
    expect(foldAccentsAndCase('NIÑO')).toBe('nino');
  });

  it('leaves a character untouched when it carries nothing to fold', () => {
    expect(foldAccentsAndCase('x')).toBe('x');
  });
});
