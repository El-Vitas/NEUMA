import type { IconifyIcon } from '@iconify/types';
import type { Config } from 'dompurify';

export const DIAGRAM_BOX_GAP = /\s+/;

/** The engine derives its own from the base colour, which hides the first pie slice on a dark page. */
export const DIAGRAM_SHARE_COLOURS = [
  '#2dd4bf',
  '#a78bfa',
  '#fbbf24',
  '#fb7185',
  '#38bdf8',
  '#a3e635',
  '#fb923c',
  '#22d3ee',
];

/** The shares stay bright in both modes, so their writing is dark in both. */
export const DIAGRAM_SHARE_TEXT_COLOUR = '#111111';

/** The engine keeps its pale daytime notes at night. */
export const DIAGRAM_DARK_NOTE_COLOURS = { BORDER: '#a08a3c', GROUND: '#3a3420', TEXT: '#f2f2ef' };

/** Single-colour icons take the colour of the text around the drawing. */
export const DIAGRAM_INK_STYLE_CLASS = 'text-foreground';

export const DIAGRAM_ZOOM_LEAST = 0.25;
export const DIAGRAM_ZOOM_MOST = 4;

export const DIAGRAM_ZOOM_WHEEL_STEP = 1.1;

export const DIAGRAM_GRIP_THRESHOLD_PX = 4;

export const DIAGRAM_ZOOM_BUTTON_STEP = 1.25;

export const DIAGRAM_ZOOM_PERCENT = 100;

export const DIAGRAM_MOVABLE_STYLE_CLASS = 'cursor-grab';

export const DIAGRAM_BOUNDED_STYLE_CLASS = 'max-h-[70vh]';

/** Unique per drawing, or two drawings render over each other. */
export const DIAGRAM_NAME_PREFIX = 'drawn-diagram-';

export const DIAGRAM_FAULT_LINE = /line (\d+)/i;

export const DIAGRAM_TRAILING_COLON = /:$/;

export const DIAGRAM_UNKNOWN_SAID = /no diagram type detected/i;

export const DIAGRAM_UNSAID = 'unknown';

export const DIAGRAM_BRAND_ICONS_NAME = 'logos';
export const DIAGRAM_MATERIAL_ICONS_NAME = 'mdi';

export const DIAGRAM_ICONS_PATH = '/api/diagram-icons/';

/** Icon sets only change when the app is rebuilt. */
export const DIAGRAM_ICONS_KEPT_SECONDS = 86_400;
export const DIAGRAM_ICONS_STALE_SECONDS = 604_800;

export const DIAGRAM_FETCHING_ATTRIBUTES = ['src', 'href', 'xlink:href', 'data', 'poster', 'srcset'];

export const DIAGRAM_FETCHING_ELEMENTS = 'img, image, iframe, object, embed, link, script, use, audio, video';

export const DIAGRAM_SANITIZE_OPTIONS: Config = {
  USE_PROFILES: { svg: true, svgFilters: true },
};

/** A shape of an icon that can be drawn again elsewhere by its id, with the id captured. */
export const DIAGRAM_ICON_NAMED_SHAPE = /<\w+\b[^>]*? id="([^"]+)"[^>]*\/>/g;

/** Where an icon draws one of its shapes again, with everything the `use` says captured. */
export const DIAGRAM_ICON_REUSE = /<use\b([^>]*)\/>/g;

export const DIAGRAM_ICON_REUSE_TARGET = /(?:xlink:)?href="#([^"]+)"/;

/** What the engine cannot draw in an icon: paint, masks and filters that point at another part of it. */
export const DIAGRAM_ICON_FLATTENED = /url\(#/;

export const DIAGRAM_ICON_MARK_PREFIX = 'whole-icon:';

/** A mark as the engine draws it, with the pack and the icon captured. */
export const DIAGRAM_ICON_MARK = new RegExp(
  String.raw`<text\b[^>]*>${DIAGRAM_ICON_MARK_PREFIX}([\w-]+):([\w-]+)</text>`,
  'g',
);

/** Every place an icon names one of its parts or points at one. */
export const DIAGRAM_ICON_PART_NAME = /( id="|url\(#|href="#)/g;

/** An icon of our packs as a diagram names it, with the pack and the icon captured. */
export const DIAGRAM_ICON_NAMED = new RegExp(
  String.raw`\b(${DIAGRAM_BRAND_ICONS_NAME}|${DIAGRAM_MATERIAL_ICONS_NAME}):([\w-]+)`,
  'g',
);

/** Drawn in place of an icon that does not exist. */
export const DIAGRAM_ICON_UNKNOWN: IconifyIcon = {
  body: [
    '<rect width="80" height="80" fill="#087ebf"/>',
    '<text x="21" y="64" fill="white" font-size="68">?</text>',
  ].join(''),
  height: 80,
  width: 80,
};

/** Matches url() targets other than fragments and data URIs. */
export const DIAGRAM_OUTSIDE_URL = /url\((?!\s*['"]?(?:#|data:))[^)]*\)/gi;

/** Removed whole, up to the semicolon: an import needs no url() around its address. */
export const DIAGRAM_SHEET_IMPORT = /@import\b[^;]*;?/gi;

/** The engine writes these out as text instead of obeying them, so they are taken out of the source before drawing. */
const DIAGRAM_UNDRAWN_TAG_NAMES = [
  'img',
  'image',
  'iframe',
  'object',
  'embed',
  'link',
  'script',
  'source',
  'track',
  'audio',
  'video',
  'span',
  'div',
  'p',
  'font',
  'small',
  'big',
  'center',
  'code',
];

export const DIAGRAM_UNDRAWN_TAG = new RegExp(
  String.raw`<\s*(?:\/\s*)?(?:${DIAGRAM_UNDRAWN_TAG_NAMES.join('|')})\b[^>]*>`,
  'gi',
);

/** Font Awesome is not one of our packs, so the engine would write the icon's name inside the label. */
export const DIAGRAM_UNDRAWN_ICON = /::icon\(fa[^)\n]*\)|\bfa[bdklrs]?:fa-[\w-]+[ \t]?/g;

/** Read from the token the theme sets: the derived token is resolved once for light and stays pale at night. */
export const DIAGRAM_GROUND_TOKEN = '--surface-container-low';
