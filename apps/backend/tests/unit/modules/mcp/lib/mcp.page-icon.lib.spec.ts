import { describe, expect, it } from 'bun:test';
import { readMcpPageIcon } from '@/modules/mcp/lib/mcp.page-icon.lib';

describe('readMcpPageIcon', () => {
  it('reads an emoji written as text', () => {
    expect(readMcpPageIcon('📌').getValue()).toEqual({ kind: 'emoji', value: '📌' });
  });

  it('reads a symbol with its colour, and with the colour of the text when none is given', () => {
    expect(readMcpPageIcon({ color: 'purple', symbol: 'network' }).getValue()).toEqual({
      color: 'purple',
      kind: 'symbol',
      name: 'network',
    });
    expect(readMcpPageIcon({ symbol: 'wallet' }).getValue()).toEqual({
      color: 'default',
      kind: 'symbol',
      name: 'wallet',
    });
  });

  it('refuses a symbol Neuma does not have, naming close ones', () => {
    const refusal = readMcpPageIcon({ symbol: 'shield checked' }).getError();

    expect(refusal).toContain('no symbol named shield checked');
    expect(refusal).toContain('shield');
  });

  it('finds close symbols by what they mean, not only by their name', () => {
    expect(readMcpPageIcon({ symbol: 'presupuesto' }).getError()).toContain('wallet');
  });

  it('says how symbols are named when nothing comes close', () => {
    expect(readMcpPageIcon({ symbol: 'qqqq' }).getError()).toContain('named in English');
  });
});
