import { describe, expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { PagesEditorToolbar } from '@/modules/pages/editor/components/pages.editor.toolbar';
import { PAGE_EDITOR_COMMANDS } from '@/modules/pages/editor/constants/pages.editor.constants';
import es from '../../../../../messages/es.json';

const showToolbar = (canFormat: boolean): void => {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <PagesEditorToolbar
        canFormat={canFormat}
        colors={{ background: null, text: null }}
        commands={PAGE_EDITOR_COMMANDS}
        conversions={[]}
        marksInUse={[]}
        onColor={() => undefined}
        onComment={() => undefined}
        onConvert={() => undefined}
        onDismiss={() => undefined}
        onRunCommand={() => undefined}
      />
    </NextIntlClientProvider>,
  );
};

describe('PagesEditorToolbar', () => {
  it('offers only commenting where the words cannot be changed', () => {
    showToolbar(false);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([es.pages.commentBlock]);
  });

  it('offers the formatting tools where they can', () => {
    showToolbar(true);

    expect(screen.getAllByRole('button').length).toBeGreaterThan(1);
  });
});
