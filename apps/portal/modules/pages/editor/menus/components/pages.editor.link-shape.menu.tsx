'use client';

import { useTranslations } from 'next-intl';
import { PAGE_EDITOR_LINK_SHAPES } from '../constants/pages.editor.link-shape.constants';
import type { PageEditorLinkShape } from '../types/pages.editor.link-shape.types';

interface IProps {
  readonly onChoose: (shape: PageEditorLinkShape) => void;
}

export const PagesEditorLinkShapeMenu = ({ onChoose }: IProps) => {
  const t = useTranslations('pages');

  return (
    <div
      aria-label={t('linkShapeLabel')}
      className="border-border bg-surface-container flex items-center gap-1 border p-1 shadow-lg"
      data-link-shape-menu="true"
      role="toolbar"
    >
      {PAGE_EDITOR_LINK_SHAPES.map((shape) => (
        <button
          className="text-foreground hover:bg-muted focus-visible:ring-ring min-h-11 px-3 text-xs focus-visible:ring-2 focus-visible:outline-none"
          key={shape}
          onClick={() => onChoose(shape)}
          type="button"
        >
          {t(`linkShape.${shape}`)}
        </button>
      ))}
    </div>
  );
};
