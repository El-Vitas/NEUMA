import {
  PAGE_ICON_SYMBOL_NAME_SET,
  PAGE_ICON_SYMBOL_NAMES,
  PAGE_ICON_SYMBOL_WORDS,
  type PageIcon,
  pageIconSchema,
  Result,
} from '@neuma/shared';
import { MCP_ICON_NAME_SEPARATORS, MCP_PAGE_ICON_INVALID_MESSAGE } from '../constants/mcp.constants';
import { MCP_PAGE_SYMBOLS_SUGGESTED_MAX } from '../constants/mcp.limits.constants';
import type { McpPageIconInput } from '../types/mcp.page-management.types';
import { foldMcpName } from './mcp.columns.lib';

const countMatches = (name: string, words: readonly string[]): number =>
  words.filter((word) => name.includes(word) || (PAGE_ICON_SYMBOL_WORDS[name] ?? []).includes(word)).length;

/** Most matching words first; among equals the shorter name, which is the plainer drawing. */
const suggestSymbols = (wanted: string): readonly string[] => {
  const words = foldMcpName(wanted)
    .split(MCP_ICON_NAME_SEPARATORS)
    .filter((word) => word !== '');
  return PAGE_ICON_SYMBOL_NAMES.map((name) => ({ matches: countMatches(name, words), name }))
    .filter(({ matches }) => matches > 0)
    .toSorted((first, second) => second.matches - first.matches || first.name.length - second.name.length)
    .slice(0, MCP_PAGE_SYMBOLS_SUGGESTED_MAX)
    .map(({ name }) => name);
};

const describeUnknownSymbol = (symbol: string): string => {
  const suggested = suggestSymbols(symbol);
  const hint =
    suggested.length === 0
      ? 'Symbols are named in English by what they draw, such as target, wallet or shield-check.'
      : `Close ones: ${suggested.join(', ')}.`;
  return `Neuma has no symbol named ${symbol}. ${hint}`;
};

/** An emoji comes as text, a symbol of Neuma's own set by its name. */
export const readMcpPageIcon = (icon: McpPageIconInput): Result<PageIcon, string> => {
  if (typeof icon !== 'string' && !PAGE_ICON_SYMBOL_NAME_SET.has(icon.symbol))
    return Result.fail(describeUnknownSymbol(icon.symbol));
  const parsed = pageIconSchema.safeParse(
    typeof icon === 'string'
      ? { kind: 'emoji', value: icon }
      : { color: icon.color, kind: 'symbol', name: icon.symbol },
  );
  return parsed.success ? Result.ok(parsed.data) : Result.fail(MCP_PAGE_ICON_INVALID_MESSAGE);
};
