'use client';

import type { UserRole } from '@neuma/shared';
import { BookOpen, ChevronRight, Download, ListChecks, MoreHorizontal, PenLine, Plus, Smile } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { usePagesExport } from '@/modules/pages/export/hooks/use.pages.export';
import { usePagesTreeSpace } from '@/modules/pages/tree/hooks/use.pages.tree';
import type { PortalLayoutSpace } from '@/modules/portal/types/portal.types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { FOCUS_RING_CLASS } from '@/shared/constants/ui.constants';
import { useSidebarPageSelection } from '@/shared/hooks/use.sidebar-page-selection.hook';
import { useSidebarSpaceDrop } from '@/shared/hooks/use.sidebar-space-drop.hook';
import { StartPageMenu } from '../start-page-menu';
import { SidebarPageTree } from './sidebar-page-tree';
import { SidebarSpaceIconDialog } from './sidebar-space-icon-dialog';
import { SidebarSpaceKindMark } from './sidebar-space-kind-mark';
import { SidebarSpaceRenameDialog } from './sidebar-space-rename-dialog';
import { SidebarTreeIcon } from './sidebar-tree-icon';

interface IProps {
  readonly canCreatePages: boolean;
  readonly isCurrentSpace: boolean;
  readonly isExpanded: boolean;
  readonly onNavigate?: () => void;
  readonly onToggle: () => void;
  readonly role: UserRole;
  readonly space: PortalLayoutSpace;
  readonly spacePath: string;
}

export const SidebarSpaceExpanded = ({
  canCreatePages,
  isCurrentSpace,
  isExpanded,
  onNavigate,
  onToggle,
  role,
  space,
  spacePath,
}: IProps) => {
  const t = useTranslations('navigation');
  const pagesT = useTranslations('pages');
  const exportT = useTranslations('pages.export');
  const router = useRouter();
  const { exportPages, isExporting } = usePagesExport();
  const spaceDrop = useSidebarSpaceDrop();
  const [isIconDialogOpen, setIsIconDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const treeView = usePagesTreeSpace(space.id);
  const hasPages = treeView.entries.length > 0;
  const childrenId = `sidebar-space-pages-${space.id}`;
  const selection = useSidebarPageSelection();

  /** A folded space hides its selection, so folding ends it instead of leaving pages picked out of sight. */
  const toggleSpace = (): void => {
    if (isExpanded) selection.stop();
    onToggle();
  };

  const startSelection = (): void => {
    if (!isExpanded) onToggle();
    selection.start();
  };

  return (
    <div className="group/space">
      <div className={cn('relative flex min-h-10 items-center pr-1', isCurrentSpace && 'bg-sidebar-accent')}>
        {hasPages ? (
          <button
            aria-controls={childrenId}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t('collapseSpace', { name: space.name }) : t('expandSpace', { name: space.name })}
            className={cn(
              'text-sidebar-foreground/60 hover:text-sidebar-foreground grid min-h-11 min-w-8 place-items-center',
              FOCUS_RING_CLASS,
            )}
            onClick={toggleSpace}
            type="button"
          >
            <ChevronRight aria-hidden="true" className={cn('size-4 transition-transform', isExpanded && 'rotate-90')} />
          </button>
        ) : (
          <span aria-hidden="true" className="w-8" />
        )}
        <Link
          aria-current={isCurrentSpace ? 'page' : undefined}
          className={cn(
            'text-sidebar-foreground/80 hover:text-sidebar-foreground relative flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm',
            FOCUS_RING_CLASS,
            isCurrentSpace && 'text-sidebar-foreground font-medium',
            'data-[sidebar-page-drop-target=nest]:bg-primary/15 data-[sidebar-page-drop-target=nest]:outline-primary/60 data-[sidebar-page-drop-target=nest]:outline',
            spaceDrop.draggedSpaceId === space.id && 'opacity-40',
          )}
          draggable={canCreatePages}
          href={spacePath}
          onClick={onNavigate}
          onDragEnd={spaceDrop.handleSpaceDragEnd}
          onDragOver={spaceDrop.handleSpaceDragOver}
          onDragStart={(event) => spaceDrop.handleSpaceDragStart(event, space.id)}
          onDrop={(event) => spaceDrop.handleSpaceDrop(event, space.id)}
        >
          {isCurrentSpace && <span aria-hidden="true" className="bg-primary absolute inset-y-2 -left-8 w-1" />}
          <SidebarTreeIcon fallback={BookOpen} icon={space.icon} />
          <span className="min-w-0 truncate">{space.name}</span>
          <SidebarSpaceKindMark kind={space.kind} />
        </Link>
        {canCreatePages && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t('spaceActions', { name: space.name })}
              className={cn(
                'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground grid size-11 shrink-0 place-items-center lg:opacity-0 lg:group-hover/space:opacity-100 lg:focus-visible:opacity-100',
                FOCUS_RING_CLASS,
              )}
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="right">
              <DropdownMenuItem onSelect={() => setIsRenameDialogOpen(true)}>
                <PenLine aria-hidden="true" className="size-4" />
                {t('renameSpace')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setIsIconDialogOpen(true)}>
                <Smile aria-hidden="true" className="size-4" />
                {t('changeSpaceIcon')}
              </DropdownMenuItem>
              {hasPages && (
                <DropdownMenuItem onSelect={startSelection}>
                  <ListChecks aria-hidden="true" className="size-4" />
                  {pagesT('selection.enter')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                disabled={isExporting}
                onSelect={() =>
                  exportPages({ exportedName: space.name, pageId: null, scope: 'space', spaceId: space.id })
                }
              >
                <Download aria-hidden="true" className="size-4" />
                {exportT('spaceAction')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {canCreatePages && (
          <StartPageMenu align="end" onNavigate={onNavigate} spaceId={space.id}>
            <button
              aria-label={pagesT('createPage')}
              className={cn(
                'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground grid size-11 shrink-0 place-items-center lg:opacity-0 lg:group-hover/space:opacity-100 lg:focus-visible:opacity-100',
                FOCUS_RING_CLASS,
              )}
              title={pagesT('createPage')}
              type="button"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </StartPageMenu>
        )}
      </div>
      {hasPages && isExpanded && (
        <SidebarPageTree
          id={childrenId}
          onNavigate={onNavigate}
          role={role}
          selection={selection}
          spaceId={space.id}
          treeView={treeView}
        />
      )}
      {isIconDialogOpen && (
        <SidebarSpaceIconDialog
          onChanged={() => router.refresh()}
          onClose={() => setIsIconDialogOpen(false)}
          space={{ icon: space.icon, id: space.id, name: space.name }}
        />
      )}
      {isRenameDialogOpen && (
        <SidebarSpaceRenameDialog
          onClose={() => setIsRenameDialogOpen(false)}
          onRenamed={() => router.refresh()}
          space={{ id: space.id, name: space.name }}
        />
      )}
    </div>
  );
};
