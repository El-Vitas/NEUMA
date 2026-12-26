'use client';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { ROUTES } from '@/shared/routes/constants/routes.constants';
import type { PageBreadcrumbParent } from '../../tree/types/pages.tree.types';
import { resolveBreadcrumbLabel, splitBreadcrumbParentPages } from '../lib/pages.breadcrumb.lib';

interface IProps {
  readonly parentPages: readonly PageBreadcrumbParent[];
  readonly spaceId: string;
  readonly spaceName?: string;
  readonly title: string;
}

export const PagesBreadcrumb = ({ parentPages, spaceId, spaceName, title }: IProps) => {
  const t = useTranslations('pages');
  const currentTitle = resolveBreadcrumbLabel(title, t('untitled'));
  const { collapsedParentPages, visibleParentPages } = splitBreadcrumbParentPages(parentPages);

  return (
    <nav aria-label={t('location')} className="min-w-0 overflow-x-auto">
      <ol className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
        <li className="shrink-0">
          <Link
            className="hover:text-foreground focus-visible:ring-ring rounded-none p-1 focus-visible:ring-2 focus-visible:outline-none"
            href={ROUTES.PORTAL_SPACE(spaceId)}
          >
            {resolveBreadcrumbLabel(spaceName, t('spaceRoot'))}
          </Link>
        </li>
        {collapsedParentPages.length > 0 && (
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight aria-hidden="true" className="size-3 shrink-0" />
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t('breadcrumb.expandCollapsed')}
                className="hover:text-foreground focus-visible:ring-ring flex min-h-11 min-w-11 items-center justify-center rounded-none p-1 focus-visible:ring-2 focus-visible:outline-none"
                type="button"
              >
                {t('breadcrumb.collapsedMark')}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {collapsedParentPages.map((parentPage) => (
                  <DropdownMenuItem asChild key={parentPage.id}>
                    <Link href={ROUTES.PORTAL_SPACE_PAGE(spaceId, parentPage.id)}>
                      {resolveBreadcrumbLabel(parentPage.title, t('untitled'))}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        )}
        {visibleParentPages.map((parentPage) => (
          <li className="flex min-w-0 items-center gap-1" key={parentPage.id}>
            <ChevronRight aria-hidden="true" className="size-3 shrink-0" />
            <Link
              className="hover:text-foreground focus-visible:ring-ring max-w-40 truncate rounded-none p-1 focus-visible:ring-2 focus-visible:outline-none sm:max-w-56"
              href={ROUTES.PORTAL_SPACE_PAGE(spaceId, parentPage.id)}
              title={resolveBreadcrumbLabel(parentPage.title, t('untitled'))}
            >
              {resolveBreadcrumbLabel(parentPage.title, t('untitled'))}
            </Link>
          </li>
        ))}
        {/* It takes what is left over: its name is the title right below, while the way back is only said here. */}
        <li aria-current="page" className="text-foreground flex min-w-24 flex-1 items-center gap-1">
          <ChevronRight aria-hidden="true" className="text-primary size-3 shrink-0" />
          <span className="max-w-44 truncate p-1 font-medium sm:max-w-64" title={currentTitle}>
            {currentTitle}
          </span>
        </li>
      </ol>
    </nav>
  );
};
