import { describe, expect, it } from 'bun:test';
import { pageEditorSchema } from '@/modules/pages/editor/lib/pages.editor.schema';
import { createPageSubpageNodeView } from '@/modules/pages/editor/structure/lib/pages.editor.subpage.node-view.lib';

const LABELS = { subpage: 'Subpage', untitled: 'Untitled' };

const nameOfTheLine = (liveTitle: string | null, label: string): string | null => {
  const node = pageEditorSchema.node('subpage', { label, pageId: 'child', spaceId: 'space' });
  const view = createPageSubpageNodeView(
    node,
    LABELS,
    () => liveTitle,
    () => null,
  );
  return (view.dom as HTMLAnchorElement).textContent;
};

describe('createPageSubpageNodeView', () => {
  it('says what the child page is called now', () => {
    expect(nameOfTheLine('Onboarding', 'Old name')).toBe('Onboarding');
  });

  it('falls back to the stored name of a page it cannot read', () => {
    expect(nameOfTheLine(null, 'Old name')).toBe('Old name');
  });

  it('calls a child page without a title untitled, instead of showing an empty line', () => {
    expect(nameOfTheLine('', 'Untitled')).toBe('Untitled');
  });
});
