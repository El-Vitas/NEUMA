import { describe, expect, it } from 'bun:test';
import type { IconifyJSON } from '@iconify/types';
import { icons as brandIcons } from '@iconify-json/logos';
import {
  addUnknownIcons,
  drawMarkedIcons,
  markIconsTheEngineFlattens,
  readNamedIcons,
} from '@/shared/lib/diagram.icon-marks.lib';

const SHADED =
  '<defs><linearGradient id="shade"><stop stop-color="red"/></linearGradient></defs><path fill="url(#shade)" d="M0 0h4"/>';

const pack: IconifyJSON = {
  aliases: { other: { parent: 'plain' } },
  icons: { plain: { body: '<path d="M0 0h4"/>' }, shaded: { body: SHADED } },
  prefix: 'logos',
};

const drawAsTheEngine = (name: string): string =>
  `<svg><g>${markIconsTheEngineFlattens(pack).icons[name]?.body ?? ''}</g></svg>`;

describe('markIconsTheEngineFlattens', () => {
  it('gives the text colour to the shapes that say none, or a black logo is lost on a dark page', () => {
    expect(markIconsTheEngineFlattens(pack).icons.plain?.body).toBe('<g fill="currentColor"><path d="M0 0h4"/></g>');
  });

  it('gives the engine nothing it would flatten, in the whole brand pack', () => {
    const flattened = Object.values(markIconsTheEngineFlattens(brandIcons).icons).filter(({ body }) =>
      body.includes('url(#'),
    );

    expect(flattened).toEqual([]);
  });
});

describe('drawMarkedIcons', () => {
  it('puts the whole icon where its mark was drawn', () => {
    const drawn = drawMarkedIcons(drawAsTheEngine('shaded'), 'one', new Map([['logos', pack]]));

    expect(drawn).toContain('<linearGradient id="one-0-shade">');
    expect(drawn).toContain('fill="url(#one-0-shade)"');
    expect(drawn).not.toContain('<text');
  });

  it('names the parts of each copy apart, so one drawing never paints another', () => {
    const twice = drawAsTheEngine('shaded') + drawAsTheEngine('shaded');
    const drawn = drawMarkedIcons(twice, 'one', new Map([['logos', pack]]));
    const names = [...drawn.matchAll(/ id="([^"]+)"/g)].map(([, name]) => name);

    expect(names).toEqual(['one-0-shade', 'one-1-shade']);
  });

  it('leaves a mark that names no known icon as it was written', () => {
    const written = drawAsTheEngine('shaded');

    expect(drawMarkedIcons(written, 'one', new Map())).toBe(written);
  });
});

describe('readNamedIcons', () => {
  it('reads the icons of our packs, however the diagram names them', () => {
    const named = readNamedIcons(
      'architecture-beta\n service a(logos:aws)[A]\n B@{ icon: "logos:nope" }\n C@{ icon: "mdi:server" }\n D[note:item]',
    );

    expect(named).toEqual(
      new Map([
        ['logos', ['aws', 'nope']],
        ['mdi', ['server']],
      ]),
    );
  });
});

describe('addUnknownIcons', () => {
  it('draws a question mark for a name the pack does not have', () => {
    expect(addUnknownIcons(pack, ['plain', 'nope']).icons.nope?.body).toContain('?</text>');
  });

  it('changes nothing when every name is known, by an alias too', () => {
    expect(addUnknownIcons(pack, ['plain', 'other'])).toBe(pack);
  });

  it('takes a name every object carries for an unknown one', () => {
    expect(Object.hasOwn(addUnknownIcons(pack, ['constructor']).icons, 'constructor')).toBe(true);
  });
});
