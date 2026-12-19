import { dynamicIconImports, type IconName } from 'lucide-react/dynamic';
import { PAGE_ICON_COLOR_STYLE_CLASSES } from '../../../appearance/constants/pages.icon.colors.constants';
import { isOfferedPageIconSymbol, resolvePageIconImageUrl } from '../../../appearance/lib/pages.icon.lib';
import type { PageIcon, PageIconColor } from '../../../appearance/types/pages.icon.types';
import {
  PAGE_EDITOR_MARKS,
  PAGE_EDITOR_PAGE_ICON_EMOJI_STYLE_CLASS,
  PAGE_EDITOR_SVG_NAMESPACE,
} from '../../blocks/constants/pages.editor.blocks.constants';
import type { PageSymbolPiece } from '../types/pages.editor.page-icon.types';
import { createPageMark } from './pages.editor.marks.lib';

const createSymbolPiece = ([name, { key: _key, ...attributes }]: PageSymbolPiece): SVGElement => {
  const piece = document.createElementNS(PAGE_EDITOR_SVG_NAMESPACE, name);
  for (const [attribute, setting] of Object.entries(attributes)) piece.setAttribute(attribute, String(setting));
  return piece;
};

/** A drawing that does not arrive leaves the plain page mark, never a gap. */
const fillSymbolMark = async (mark: SVGSVGElement, name: IconName): Promise<void> => {
  try {
    const { __iconData: drawing } = await dynamicIconImports[name]();
    mark.replaceChildren(...drawing.node.map((piece) => createSymbolPiece(piece)));
  } catch {
    mark.replaceChildren(...createPageMark(PAGE_EDITOR_MARKS.page).childNodes);
  }
};

const createSymbolMark = (name: IconName, color: PageIconColor, boxClass: string): SVGSVGElement => {
  const mark = createPageMark([]);
  mark.setAttribute('class', `${boxClass} ${PAGE_ICON_COLOR_STYLE_CLASSES[color]}`);
  void fillSymbolMark(mark, name);
  return mark;
};

const createEmojiMark = (emoji: string): HTMLElement => {
  const mark = document.createElement('span');
  mark.setAttribute('aria-hidden', 'true');
  mark.className = PAGE_EDITOR_PAGE_ICON_EMOJI_STYLE_CLASS;
  mark.textContent = emoji;
  return mark;
};

const createImageMark = (address: string, boxClass: string): HTMLImageElement => {
  const mark = document.createElement('img');
  mark.alt = '';
  mark.className = `${boxClass} object-cover`;
  mark.src = address;
  return mark;
};

const createPlainMark = (boxClass: string): SVGSVGElement => {
  const mark = createPageMark(PAGE_EDITOR_MARKS.page);
  mark.setAttribute('class', boxClass);
  return mark;
};

/**
 * The icon of a page wherever the editor names one. It is looked up live, not stored in the block, so changing a
 * page's icon updates every place that names it. `boxClass` sizes every kind but emojis, which are as wide as drawn.
 */
export const createPageIconMark = (icon: PageIcon | null, boxClass: string): HTMLElement | SVGSVGElement => {
  switch (icon?.kind) {
    case 'emoji':
      return createEmojiMark(icon.value);
    case 'image':
      return createImageMark(resolvePageIconImageUrl(icon), boxClass);
    case 'symbol':
      return isOfferedPageIconSymbol(icon.name)
        ? createSymbolMark(icon.name, icon.color, boxClass)
        : createPlainMark(boxClass);
    default:
      return createPlainMark(boxClass);
  }
};
