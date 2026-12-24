import type { IconifyJSON } from '@iconify/types';
import {
  DIAGRAM_ICON_FLATTENED,
  DIAGRAM_ICON_MARK,
  DIAGRAM_ICON_MARK_PREFIX,
  DIAGRAM_ICON_NAMED,
  DIAGRAM_ICON_PART_NAME,
  DIAGRAM_ICON_UNKNOWN,
} from '@/shared/constants/diagram.constants';

/** Shapes that say no colour take the text's: black by default, they would be lost on a dark page. */
const wearTheTextColour = (body: string): string => `<g fill="currentColor">${body}</g>`;

/**
 * The engine drops gradients, masks and filters, which leaves one brand logo in five as a plain silhouette. It gets
 * those as a text mark instead, and `drawMarkedIcons` puts the whole logo where the mark was drawn.
 */
export const markIconsTheEngineFlattens = (pack: IconifyJSON): IconifyJSON => ({
  ...pack,
  icons: Object.fromEntries(
    Object.entries(pack.icons).map(([name, icon]) => [
      name,
      {
        ...icon,
        body: DIAGRAM_ICON_FLATTENED.test(icon.body)
          ? `<text>${DIAGRAM_ICON_MARK_PREFIX}${pack.prefix}:${name}</text>`
          : wearTheTextColour(icon.body),
      },
    ]),
  ),
});

/** Ids are shared by the whole page: without a name of its own, a logo is painted with another one's gradient. */
export const drawMarkedIcons = (svg: string, drawingName: string, packs: ReadonlyMap<string, IconifyJSON>): string => {
  let copies = 0;
  return svg.replace(DIAGRAM_ICON_MARK, (mark: string, prefix: string, name: string) => {
    const body = packs.get(prefix)?.icons[name]?.body;
    if (body === undefined) return mark;
    const own = `${drawingName}-${String(copies)}-`;
    copies += 1;
    return wearTheTextColour(body.replace(DIAGRAM_ICON_PART_NAME, `$1${own}`));
  });
};

/** The icons a diagram names, by pack. */
export const readNamedIcons = (source: string): ReadonlyMap<string, readonly string[]> => {
  const named = new Map<string, string[]>();
  for (const [, prefix = '', name = ''] of source.matchAll(DIAGRAM_ICON_NAMED)) {
    named.set(prefix, [...(named.get(prefix) ?? []), name]);
  }
  return named;
};

/** The engine leaves an empty space for an icon it does not know, which hides that the name is wrong. */
export const addUnknownIcons = (pack: IconifyJSON, names: readonly string[]): IconifyJSON => {
  const unknown = names.filter((name) => !Object.hasOwn(pack.icons, name) && !Object.hasOwn(pack.aliases ?? {}, name));
  if (unknown.length === 0) return pack;
  return {
    ...pack,
    icons: { ...pack.icons, ...Object.fromEntries(unknown.map((name) => [name, DIAGRAM_ICON_UNKNOWN])) },
  };
};
