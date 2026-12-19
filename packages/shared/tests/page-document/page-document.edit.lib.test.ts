import { describe, expect, test as it } from 'bun:test';
import { type PageContent, pageContentSchema } from '../../src/schemas/page-content.schema.js';
import {
  findPageBlock,
  insertPageBlocks,
  movePageBlocks,
  removePageBlocks,
  replacePageBlock,
  writePageBlocks,
} from '../../src/page-document/page-document.edit.lib.js';

const paragraph = (id: string, text: string) => ({
  attrs: { id },
  content: [{ text, type: 'text' }],
  type: 'paragraph',
});
const item = (id: string, text: string) => ({
  attrs: { id },
  content: [paragraph(`${id}-line`, text)],
  type: 'list_item',
});
const bulletList = (id: string, ...items: readonly unknown[]) => ({
  attrs: { id },
  content: items,
  type: 'bullet_list',
});
const page = (...content: readonly unknown[]): PageContent =>
  pageContentSchema.parse({ content, schemaVersion: 1, type: 'doc' });

const ids = (content: PageContent): readonly string[] =>
  content.content.map((node) => (node as { attrs: { id: string } }).attrs.id);

const intro = paragraph('intro', 'Intro');
const outro = paragraph('outro', 'Cierre');
const list = bulletList('list', item('one', 'Uno'), item('two', 'Dos'));

describe('findPageBlock', () => {
  it('finds a block at the top of the page', () => {
    expect(findPageBlock([intro, list], 'intro')).toEqual(intro);
  });

  it('finds a block however deep it sits', () => {
    expect(findPageBlock([intro, list], 'two')).toEqual(item('two', 'Dos'));
    expect(findPageBlock([intro, list], 'two-line')).toEqual(paragraph('two-line', 'Dos'));
  });

  it('finds nothing when no block has that id', () => {
    expect(findPageBlock([intro, list], 'gone')).toBeNull();
  });
});

describe('the ids a page already uses', () => {
  it('refuses to insert a block with an id another block already has', () => {
    expect(insertPageBlocks(page(intro), { at: 'end' }, [paragraph('intro', 'Otra')]).getError()).toContain(
      'already has a block intro',
    );
  });

  it('refuses a replacement that brings inside it the id of another block', () => {
    const replacement = bulletList('x', item('intro', 'Repetido'));

    expect(replacePageBlock(page(intro, list), 'list', replacement).getError()).toContain('already has a block intro');
  });

  it('lets a replacement keep the ids of what it replaces', () => {
    expect(replacePageBlock(page(intro, list), 'list', list).isOk()).toBe(true);
  });
});

describe('writePageBlocks', () => {
  const emptyLine = { attrs: { id: 'empty' }, content: [], type: 'paragraph' };

  it('takes the place of the empty line of a blank page', () => {
    expect(ids(writePageBlocks(page(emptyLine), { at: 'end' }, [paragraph('a', 'A')]).getValue())).toEqual(['a']);
    expect(ids(writePageBlocks(page(emptyLine), { at: 'start' }, [paragraph('a', 'A')]).getValue())).toEqual(['a']);
  });

  it('keeps an empty line that is named as the place, or that sits among other blocks', () => {
    expect(ids(writePageBlocks(page(emptyLine), { after: 'empty' }, [paragraph('a', 'A')]).getValue())).toEqual([
      'empty',
      'a',
    ]);
    expect(ids(writePageBlocks(page(intro, emptyLine), { at: 'end' }, [paragraph('a', 'A')]).getValue())).toEqual([
      'intro',
      'empty',
      'a',
    ]);
  });

  it('keeps a page whose only line has words', () => {
    expect(ids(writePageBlocks(page(intro), { at: 'end' }, [paragraph('a', 'A')]).getValue())).toEqual(['intro', 'a']);
  });
});

describe('insertPageBlocks', () => {
  it('puts blocks after the one named, in the order given', () => {
    const edited = insertPageBlocks(page(intro, outro), { after: 'intro' }, [paragraph('a', 'A'), paragraph('b', 'B')]);

    expect(ids(edited.getValue())).toEqual(['intro', 'a', 'b', 'outro']);
  });

  it('puts blocks at the start or the end of the page', () => {
    expect(ids(insertPageBlocks(page(intro), { at: 'start' }, [paragraph('a', 'A')]).getValue())).toEqual([
      'a',
      'intro',
    ]);
    expect(ids(insertPageBlocks(page(intro), { at: 'end' }, [paragraph('a', 'A')]).getValue())).toEqual(['intro', 'a']);
  });

  it('adds the items of a list to the list it lands in', () => {
    const edited = insertPageBlocks(page(list), { after: 'one' }, [bulletList('new', item('mid', 'Medio'))]);

    expect(JSON.stringify(edited.getValue().content)).toBe(
      JSON.stringify([bulletList('list', item('one', 'Uno'), item('mid', 'Medio'), item('two', 'Dos'))]),
    );
  });

  it('refuses a block that does not fit among the items of a list, saying where it would', () => {
    expect(insertPageBlocks(page(list), { after: 'one' }, [paragraph('a', 'A')]).getError()).toContain('list');
  });

  it('puts blocks under an item, after its own line', () => {
    const edited = insertPageBlocks(page(list), { at: 'start', inside: 'one' }, [
      bulletList('sub', item('nested', 'Sub')),
    ]);

    expect(edited.getValue().content[0]).toMatchObject({
      content: [{ content: [{ attrs: { id: 'one-line' } }, { attrs: { id: 'sub' }, type: 'bullet_list' }] }, {}],
    });
  });

  it('says which block it could not find', () => {
    expect(insertPageBlocks(page(intro), { after: 'missing' }, [paragraph('a', 'A')]).getError()).toContain('missing');
  });
});

describe('replacePageBlock', () => {
  it('replaces a block and keeps its id, so its links keep working', () => {
    const edited = replacePageBlock(page(intro, outro), 'intro', {
      content: [{ text: 'Nuevo', type: 'text' }],
      type: 'heading',
      attrs: { level: 2 },
    });

    expect(edited.getValue().content[0]).toEqual({
      attrs: { id: 'intro', level: 2 },
      content: [{ text: 'Nuevo', type: 'text' }],
      type: 'heading',
    });
  });

  it('replaces an item with the single item of the list written for it', () => {
    const edited = replacePageBlock(page(list), 'two', bulletList('x', item('ignored', 'Otro')));

    expect(edited.getValue().content[0]).toMatchObject({
      content: [{ attrs: { id: 'one' } }, { attrs: { id: 'two' } }],
    });
    expect(JSON.stringify(edited.getValue())).toContain('Otro');
  });
});

describe('removePageBlocks', () => {
  it('removes the blocks named and nothing else', () => {
    expect(ids(removePageBlocks(page(intro, list, outro), ['list']).getValue())).toEqual(['intro', 'outro']);
  });

  it('takes away a list left with no items', () => {
    expect(ids(removePageBlocks(page(intro, list), ['one', 'two']).getValue())).toEqual(['intro']);
  });

  it('leaves an empty page with one empty paragraph, as the editor does', () => {
    expect(removePageBlocks(page(intro), ['intro']).getValue().content).toEqual([{ content: [], type: 'paragraph' }]);
  });

  it('refuses, without removing anything, when one of the blocks is not there', () => {
    expect(removePageBlocks(page(intro, outro), ['intro', 'missing']).getError()).toContain('missing');
  });
});

describe('movePageBlocks', () => {
  it('moves blocks after another one, keeping their ids', () => {
    expect(ids(movePageBlocks(page(intro, list, outro), ['intro'], { after: 'outro' }).getValue())).toEqual([
      'list',
      'outro',
      'intro',
    ]);
  });

  it('moving every block of the page leaves no empty line behind', () => {
    expect(ids(movePageBlocks(page(intro, outro), ['intro', 'outro'], { at: 'start' }).getValue())).toEqual([
      'intro',
      'outro',
    ]);
    expect(ids(movePageBlocks(page(intro), ['intro'], { at: 'end' }).getValue())).toEqual(['intro']);
  });

  it('refuses to move a block into itself', () => {
    expect(movePageBlocks(page(list), ['list'], { after: 'one' }).getError()).toContain('inside');
  });

  it('moves a block named together with one inside it only once', () => {
    const moved = movePageBlocks(page(intro, list, outro), ['list', 'two'], { after: 'outro' }).getValue();

    expect(ids(moved)).toEqual(['intro', 'outro', 'list']);
    expect(JSON.stringify(moved).match(/"id":"two"/g)).toHaveLength(1);
  });
});
