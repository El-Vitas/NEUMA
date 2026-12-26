import { describe, expect, it, mock } from 'bun:test';
import { render, screen } from '@testing-library/react';
import type { PageRow } from '@/modules/pages/collections/types/pages.schema.types';
import { MockNavigationLink } from '../../../../mocks/navigation.link.mock';

mock.module('@/i18n/navigation', () => ({ Link: MockNavigationLink }));
mock.module('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

const { PagesCollectionRowTitle } = await import('@/modules/pages/collections/components/pages.collection.row-title');

const address = 'https://example.com/a/very/long/address/without/a/single/space';

const row: PageRow = {
  id: 'row-1',
  lifecycle: 'ACTIVE',
  order: 0,
  parentId: 'collection-1',
  propertyValues: {},
  spaceId: 'space-1',
  title: address,
  version: 1,
};

describe('the title of a row on a card or in a list', () => {
  it('breaks even a word with no spaces instead of running out of its card', () => {
    render(<PagesCollectionRowTitle openFullPageLabel="Open" row={row} spaceId="space-1" untitledLabel="Untitled" />);

    expect(screen.getByRole('link', { name: address }).classList.contains('wrap-anywhere')).toBe(true);
  });
});
