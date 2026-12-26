/** Each one hangs a new page from the one being written, so it needs that page to exist. */
export const PAGE_EDITOR_CHILD_PAGE_COMMANDS: ReadonlySet<string> = new Set(['collection', 'subpage']);

export const PAGE_EDITOR_SLASH_QUERY_PATTERN = /(?:^|\s)\/([^\s/]*)$/;
export const PAGE_EDITOR_MENTION_QUERY_PATTERN = /(?:^|\s)@([^\s]*)$/;
export const PAGE_EDITOR_EMOJI_QUERY_PATTERN = /(?:^|\s):(\p{L}+)$/u;
