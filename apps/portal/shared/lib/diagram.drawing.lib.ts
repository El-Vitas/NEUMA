import type { IconifyJSON } from '@iconify/types';
import { elkLayouts } from '@mermaid-js/layout-elk';
import { handDrawn } from '@mermaid-js/plugin-hand-drawn';
import { icons } from '@mermaid-js/plugin-icons';
import { math } from '@mermaid-js/plugin-math';
import mermaid from 'mermaid';
import {
  DIAGRAM_DARK_NOTE_COLOURS,
  DIAGRAM_GROUND_TOKEN,
  DIAGRAM_ICONS_PATH,
  DIAGRAM_NAME_PREFIX,
  DIAGRAM_SHARE_COLOURS,
  DIAGRAM_SHARE_TEXT_COLOUR,
} from '@/shared/constants/diagram.constants';
import { DARK_THEME_CLASS, THEME_ROOT_ATTRIBUTE } from '@/shared/constants/theme.constants';
import { describeDiagramFault } from '@/shared/lib/diagram.fault.lib';
import {
  addUnknownIcons,
  drawMarkedIcons,
  markIconsTheEngineFlattens,
  readNamedIcons,
} from '@/shared/lib/diagram.icon-marks.lib';
import { keepTheDiagramSourceToItself, keepTheDrawingToItself } from '@/shared/lib/diagram.trust.lib';
import type { Drawn } from '@/shared/types/diagram.types';

let named = 0;
let taught: Promise<void> | null = null;
let inTurn: Promise<unknown> = Promise.resolve();
const wholeBooks = new Map<string, IconifyJSON>();
const markedBooks = new Map<string, IconifyJSON>();

const isBookOfPictures = (answered: unknown): answered is IconifyJSON =>
  typeof answered === 'object' && answered !== null && 'prefix' in answered && 'icons' in answered;

const askForBookOfPictures = async (name: string): Promise<IconifyJSON> => {
  const answer = await fetch(`${DIAGRAM_ICONS_PATH}${name}`);
  if (!answer.ok) throw new Error('diagram-icons-unavailable');
  const said: unknown = await answer.json();
  if (!isBookOfPictures(said)) throw new Error('diagram-icons-unreadable');
  return said;
};

const bringMarkedBook = async (name: string): Promise<IconifyJSON> => {
  const kept = markedBooks.get(name);
  if (kept !== undefined) return kept;
  const whole = await askForBookOfPictures(name);
  const marked = markIconsTheEngineFlattens(whole);
  wholeBooks.set(name, whole);
  markedBooks.set(name, marked);
  return marked;
};

/** Icon packs are served by us and only when a diagram names one, so drawing never contacts a third-party server. */
const bringTheIconsOf = async (source: string): Promise<void> => {
  const books = await Promise.all(
    [...readNamedIcons(source)].map(async ([name, wanted]) => ({
      icons: addUnknownIcons(await bringMarkedBook(name), wanted),
      name,
    })),
  );
  if (books.length > 0) mermaid.registerIconPacks(books);
};

/**
 * The engine draws icons, formulas, the hand-drawn look and ELK layouts only with these plugins. The HTML labels
 * plugin stays out: it returns a drawing with holes that only a live page fills, so a download would lose its text.
 * A failed registration is forgotten so the next diagram retries instead of failing all session.
 */
const teachTheEngineOnce = (): Promise<void> => {
  taught ??= mermaid.registerPlugins([icons, math, handDrawn, elkLayouts]).catch((reason: unknown) => {
    taught = null;
    throw reason;
  });
  return taught;
};

const isNight = (): boolean =>
  document.querySelector(`[${THEME_ROOT_ATTRIBUTE}]`)?.classList.contains(DARK_THEME_CLASS) === true;

const readToken = (worn: CSSStyleDeclaration, name: string, otherwise: string): string => {
  const said = worn.getPropertyValue(name).trim();
  return said.length === 0 || said.includes('var(') ? otherwise : said;
};

/** With an inherited font the engine measures in one font and draws in another, so text overflows its box. */
const readLook = (): { readonly edgeLabelBackground: string; readonly fontFamily: string } => {
  const dressed = document.querySelector(`[${THEME_ROOT_ATTRIBUTE}]`) ?? document.body;
  const worn = getComputedStyle(dressed);
  return {
    edgeLabelBackground: readToken(worn, DIAGRAM_GROUND_TOKEN, 'transparent'),
    fontFamily: worn.fontFamily,
  };
};

const nameTheShareColours = (): Record<string, string> =>
  Object.fromEntries(DIAGRAM_SHARE_COLOURS.map((colour, index) => [`pie${String(index + 1)}`, colour]));

const nameTheNightNoteColours = (): Record<string, string> => ({
  noteBkgColor: DIAGRAM_DARK_NOTE_COLOURS.GROUND,
  noteBorderColor: DIAGRAM_DARK_NOTE_COLOURS.BORDER,
  noteTextColor: DIAGRAM_DARK_NOTE_COLOURS.TEXT,
});

/** Applied before each drawing, so a diagram follows the page from day to night. */
const dressTheEngine = (): void => {
  const look = readLook();
  const isDark = isNight();
  mermaid.initialize({
    fontFamily: look.fontFamily,
    securityLevel: 'strict',
    startOnLoad: false,
    theme: isDark ? 'dark' : 'default',
    themeVariables: {
      edgeLabelBackground: look.edgeLabelBackground,
      pieSectionTextColor: DIAGRAM_SHARE_TEXT_COLOUR,
      ...nameTheShareColours(),
      ...(isDark ? nameTheNightNoteColours() : {}),
    },
  });
};

/** The source is untrusted: links are disarmed, tags stripped and no external address survives. */
export const drawDiagram = async (source: string): Promise<Drawn> => {
  const waited = inTurn;
  const turn = (async (): Promise<Drawn> => {
    await waited;
    return drawInTurn(source);
  })();
  inTurn = turn.catch(() => undefined);
  return turn;
};

/** The engine has global settings: concurrent draws would colour the first with the second's settings. */
const drawInTurn = async (source: string): Promise<Drawn> => {
  try {
    await teachTheEngineOnce();
    await bringTheIconsOf(source);
    dressTheEngine();
    named += 1;
    const name = `${DIAGRAM_NAME_PREFIX}${String(named)}`;
    const { svg } = await mermaid.render(name, keepTheDiagramSourceToItself(source));
    return { fault: null, html: keepTheDrawingToItself(drawMarkedIcons(svg, name, wholeBooks)) };
  } catch (error) {
    return { fault: describeDiagramFault(error), html: null };
  }
};
