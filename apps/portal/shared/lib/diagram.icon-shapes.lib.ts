import type { IconifyJSON } from '@iconify/types';
import {
  DIAGRAM_ICON_NAMED_SHAPE,
  DIAGRAM_ICON_REUSE,
  DIAGRAM_ICON_REUSE_TARGET,
} from '@/shared/constants/diagram.constants';

const readNamedShapes = (body: string): ReadonlyMap<string, string> =>
  new Map(
    [...body.matchAll(DIAGRAM_ICON_NAMED_SHAPE)].map(([shape, id = '']) => [id, shape.replace(` id="${id}"`, '')]),
  );

/**
 * The engine's sanitiser drops every `use`, so a logo that draws itself through one comes out blank. Each is replaced
 * by the shape it points at; what the `use` says of its own (colour, filter, position) goes on a group around it.
 */
export const drawReusedShapes = (body: string): string => {
  const shapes = readNamedShapes(body);
  return body.replace(DIAGRAM_ICON_REUSE, (reuse: string, said: string) => {
    const shape = shapes.get(DIAGRAM_ICON_REUSE_TARGET.exec(said)?.[1] ?? '');
    if (shape === undefined) return reuse;
    const own = said.replace(DIAGRAM_ICON_REUSE_TARGET, '').trim();
    return own.length === 0 ? shape : `<g ${own}>${shape}</g>`;
  });
};

export const drawReusedShapesOfPack = (pack: IconifyJSON): IconifyJSON => ({
  ...pack,
  icons: Object.fromEntries(
    Object.entries(pack.icons).map(([name, icon]) => [name, { ...icon, body: drawReusedShapes(icon.body) }]),
  ),
});
