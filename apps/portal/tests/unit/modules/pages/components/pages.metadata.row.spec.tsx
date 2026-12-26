import { describe, expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';

const { PagesMetadataRow } = await import('@/modules/pages/components/pages.metadata.row');

describe('PagesMetadataRow', () => {
  it('associates the label with its value through the given label id', () => {
    render(
      <PagesMetadataRow label="Location" labelId="row-label">
        <span>Marketing</span>
      </PagesMetadataRow>,
    );

    expect(screen.getByText('Location').id).toBe('row-label');
    expect(screen.getByText('Marketing')).toBeDefined();
  });

  // The side panel is narrow inside a wide window, where asking the window for room cut the value off.
  it('stacks the label above the value unless its own box has room, whatever the window has', () => {
    const { container } = render(
      <PagesMetadataRow label="Location" labelId="row-label">
        <span>Marketing</span>
      </PagesMetadataRow>,
    );

    const box = container.firstElementChild;
    expect(box?.classList.contains('@container')).toBe(true);
    expect(box?.firstElementChild?.className).toContain('flex-col');
    expect(box?.firstElementChild?.className).toContain('@xs:flex-row');
  });
});
