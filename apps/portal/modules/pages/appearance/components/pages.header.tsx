'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, type RefObject, useId } from 'react';
import { cn } from '@/lib/utils';
import { PageFavoriteToggle } from '@/shared/components/portal/page-favorite-toggle';
import { RecentPageRecorder } from '@/shared/components/portal/recents-recorder';
import { EMPTY_PAGE_INFO } from '../../constants/pages.constants';
import { PagesEditorSaveState } from '../../editor/components/pages.editor.save-state';
import { createEmptyPageContent } from '../../editor/lib/pages.editor.lib';
import { PagesHistoryPanel } from '../../history/components/pages.history.panel';
import { usePagesDocumentTitle } from '../../hooks/use.pages.document-title';
import { PagesInboxBell } from '../../inbox/components/pages.inbox.bell';
import { buildPageDocumentTitle } from '../../lib/pages.lib';
import { PagesBreadcrumb } from '../../navigation/components/pages.breadcrumb';
import type { PageBreadcrumbParent } from '../../tree/types/pages.tree.types';
import { PagesInfoPanel } from '../../trust/components/pages.info.panel';
import { PagesUsageRecorder } from '../../trust/components/pages.usage.recorder';
import type { PageInfoMetadata } from '../../trust/types/pages.info.types';
import type { PagesAutosaveDisplayState } from '../../types/pages.autosave.types';
import type { PageContent } from '../../types/pages.types';
import { getPageAppearanceLayoutStyleClasses } from '../lib/pages.appearance.lib';
import type { PagesAppearanceResult } from '../types/pages.appearance.types';
import type { PagesCoverController } from '../types/pages.cover.types';
import type { PageIcon } from '../types/pages.icon.types';
import { PagesAppearanceMenu } from './pages.appearance.menu';
import { PagesCoverField } from './pages.cover.field';
import { PagesHeaderEmojiField } from './pages.header.emoji.field';
import { PagesHeaderLinkButton } from './pages.header.link.button';
import { PagesHeaderMoreMenu } from './pages.header.more.menu';
import { PagesIconField } from './pages.icon.field';

interface IProps {
  readonly agentRulesControl?: ReactNode;
  readonly appearance: PagesAppearanceResult;
  /** Icon and cover stay changeable where the text does not, as on a protected page. */
  readonly canDecorate?: boolean;
  readonly canEdit: boolean;
  readonly content?: PageContent;
  readonly cover?: PagesCoverController;
  readonly displayState: PagesAutosaveDisplayState;
  readonly icon?: PageIcon | null;
  readonly info?: PageInfoMetadata;
  readonly isFavorite?: boolean;
  readonly lockToggle?: ReactNode;
  readonly onIconChange?: (icon: PageIcon | null) => void;
  readonly onTitleChange: (title: string) => void;
  readonly onTitleLeft?: () => void;
  readonly pageId?: null | string;
  readonly parentPages: readonly PageBreadcrumbParent[];
  readonly proposalsControl?: ReactNode;
  readonly savedAt: Date | null;
  readonly spaceId: string;
  readonly spaceName?: string;
  readonly title: string;
  readonly titleInputRef: RefObject<HTMLTextAreaElement | null>;
  readonly trashControl?: ReactNode;
  readonly usageControl?: ReactNode;
  readonly verificationControl?: ReactNode;
}

export const PagesHeader = ({
  agentRulesControl = null,
  appearance,
  canEdit,
  canDecorate = canEdit,
  content,
  cover,
  displayState,
  icon = null,
  info = EMPTY_PAGE_INFO,
  isFavorite,
  lockToggle = null,
  onIconChange = () => undefined,
  onTitleChange,
  onTitleLeft = () => undefined,
  pageId = null,
  parentPages,
  proposalsControl = null,
  savedAt,
  spaceId,
  spaceName,
  title,
  titleInputRef,
  trashControl = null,
  usageControl = null,
  verificationControl = null,
}: IProps) => {
  const t = useTranslations('pages');
  const layoutStyleClasses = getPageAppearanceLayoutStyleClasses();
  /** The router keeps the previous page mounted, and two fields cannot share a name. */
  const titleFieldId = useId();
  usePagesDocumentTitle(pageId === null ? null : buildPageDocumentTitle(title, t('untitled')));

  return (
    <header className={cn('group space-y-4', layoutStyleClasses.width)}>
      {/*
        Actions share the breadcrumb line: beside the large title they read as part of its name.
        The button row wraps whole rather than squeezing the breadcrumb.
      */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <PagesBreadcrumb parentPages={parentPages} spaceId={spaceId} spaceName={spaceName} title={title} />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1">
          <PagesEditorSaveState displayState={displayState} savedAt={savedAt} />
          {lockToggle}
          {pageId !== null && <PagesHeaderLinkButton pageId={pageId} spaceId={spaceId} />}
          {pageId !== null && isFavorite !== undefined && (
            <PageFavoriteToggle isFavorite={isFavorite} pageId={pageId} title={title} />
          )}
          {canDecorate && cover !== undefined && <PagesCoverField controller={cover} />}
          <PagesAppearanceMenu
            onTextSizeChange={appearance.setTextSize}
            onTypographyChange={appearance.setTypography}
            preferences={appearance.preferences}
          />
          {pageId !== null && <PagesInfoPanel content={content ?? createEmptyPageContent()} info={info} />}
          {proposalsControl}
          {trashControl}
          {pageId !== null && (
            <PagesHeaderMoreMenu>
              <div className="py-1">
                <PagesHistoryPanel canEdit={canEdit} pageId={pageId} spaceId={spaceId} />
                {usageControl}
              </div>
              {agentRulesControl !== null && <div className="py-1">{agentRulesControl}</div>}
            </PagesHeaderMoreMenu>
          )}
          {/* The bell is about the reader, not this page, so it closes the row. */}
          <PagesInboxBell />
        </div>
      </div>
      {pageId !== null && (
        <PagesIconField
          canEdit={canDecorate}
          icon={icon}
          onIconChange={onIconChange}
          pageId={pageId}
          spaceId={spaceId}
          title={title}
        />
      )}
      {/* The title sizes itself by the room it has, which in the side panel is far less than the window. */}
      <div className="@container">
        <h1 className="sr-only">{title.length > 0 ? title : t('untitled')}</h1>
        <PagesHeaderEmojiField
          ariaLabel={t('titleField')}
          className="font-reading text-foreground placeholder:text-muted-foreground focus:border-primary disabled:text-foreground w-full border-0 border-b border-transparent bg-transparent px-0 py-2 text-3xl font-bold outline-none focus:ring-0 disabled:cursor-not-allowed @md:text-4xl @xl:text-5xl"
          disabled={!canEdit}
          id={titleFieldId}
          inputRef={titleInputRef}
          onChange={onTitleChange}
          onLeave={onTitleLeft}
          placeholder={t('untitled')}
          value={title}
        />
      </div>
      {pageId !== null && verificationControl !== null && <div>{verificationControl}</div>}
      {pageId !== null && spaceName !== undefined && (
        <RecentPageRecorder pageId={pageId} spaceId={spaceId} spaceName={spaceName} title={title} />
      )}
      {/* Every reader records usage; only whoever runs the workspace can see the tally. */}
      {pageId !== null && <PagesUsageRecorder pageId={pageId} />}
    </header>
  );
};
