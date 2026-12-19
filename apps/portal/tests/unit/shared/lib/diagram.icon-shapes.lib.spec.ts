import { describe, expect, it } from 'bun:test';
import { icons as brandIcons } from '@iconify-json/logos';
import { drawReusedShapes, drawReusedShapesOfPack } from '@/shared/lib/diagram.icon-shapes.lib';

describe('drawReusedShapes', () => {
  it('draws the shape itself where the icon pointed at it, without repeating its id', () => {
    const drawn = drawReusedShapes(
      '<defs><circle id="disc" cx="8" cy="8" r="8"/></defs><mask id="cut"><use href="#disc"/></mask>',
    );

    expect(drawn).toBe(
      '<defs><circle id="disc" cx="8" cy="8" r="8"/></defs><mask id="cut"><circle cx="8" cy="8" r="8"/></mask>',
    );
  });

  it('keeps the colour and the position the reuse asked for', () => {
    const drawn = drawReusedShapes(
      '<path id="leaf" d="M0 0h4"/><use fill="#fff" href="#leaf" transform="translate(2 2)"/>',
    );

    expect(drawn).toContain('transform="translate(2 2)"');
    expect(drawn).toContain('fill="#fff"');
    expect(drawn).toContain('<path d="M0 0h4"/></g>');
    expect(drawn).not.toContain('<use');
  });

  it('reads the older way of pointing at a shape', () => {
    expect(drawReusedShapes('<path id="leaf" d="M0 0h4"/><use xlink:href="#leaf"/>')).toBe(
      '<path id="leaf" d="M0 0h4"/><path d="M0 0h4"/>',
    );
  });

  it('leaves alone an icon that reuses nothing', () => {
    expect(drawReusedShapes('<path d="M0 0h4"/>')).toBe('<path d="M0 0h4"/>');
  });

  it('leaves no logo of the pack that depends on a reuse the sanitiser drops', () => {
    const { icons } = drawReusedShapesOfPack(brandIcons);
    const stillReusing = Object.entries(icons).filter(([, icon]) => icon.body.includes('<use'));

    expect(icons['nextjs-icon']?.body).not.toContain('<use');
    expect(stillReusing.map(([name]) => name)).toEqual(['waffle-icon']);
  });
});
