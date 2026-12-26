'use client';

import { PAGE_PROPOSAL_LABEL_MAX_LENGTH, PAGE_PROPOSAL_TEXT_MAX_LENGTH, PAGE_TITLE_MAX_LENGTH } from '@neuma/shared';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { PagesProseMirrorEditor } from '../../components/pages.prose-mirror.editor';
import type { ProposalSurroundings, ProposalWriting } from '../types/pages.proposals.types';

interface IProps {
  readonly initial: ProposalWriting;
  readonly isPending: boolean;
  readonly onSave: (writing: ProposalWriting, shouldSend: boolean) => void;
  /** Called on every change, so leaving can ask before losing it. */
  readonly onWrite?: () => void;
  readonly spaceId: string;
  readonly surroundings?: ProposalSurroundings;
}

export const PagesProposalComposer = (props: IProps) => {
  const { initial, isPending, onSave, onWrite, spaceId, surroundings } = props;
  const t = useTranslations('pages.proposals');
  const fieldId = useId();
  const [writing, setWriting] = useState(initial);

  const write = (change: Partial<ProposalWriting>): void => {
    onWrite?.();
    setWriting((current) => ({ ...current, ...change }));
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-name`}>{t('nameField')}</Label>
        <Input
          disabled={isPending}
          id={`${fieldId}-name`}
          maxLength={PAGE_PROPOSAL_LABEL_MAX_LENGTH}
          onChange={(event) => write({ label: event.target.value })}
          value={writing.label}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-reason`}>{t('reasonField')}</Label>
        <Input
          disabled={isPending}
          id={`${fieldId}-reason`}
          maxLength={PAGE_PROPOSAL_TEXT_MAX_LENGTH}
          onChange={(event) => write({ reason: event.target.value })}
          value={writing.reason}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-title`}>{t('titleField')}</Label>
        <Input
          disabled={isPending || writing.trashes}
          id={`${fieldId}-title`}
          maxLength={PAGE_TITLE_MAX_LENGTH}
          onChange={(event) => write({ title: event.target.value })}
          value={writing.title}
        />
      </div>
      {!writing.trashes && (
        <section aria-label={t('contentField')} className="border p-3 [&_.ProseMirror]:min-h-32!">
          <PagesProseMirrorEditor
            {...surroundings}
            canEdit={!isPending}
            content={initial.content}
            onContentChange={(content) => write({ content })}
            pageId={null}
            spaceId={spaceId}
          />
        </section>
      )}
      <div className="flex min-h-8 items-center gap-2">
        <Checkbox
          checked={writing.trashes}
          disabled={isPending}
          id={`${fieldId}-trash`}
          onCheckedChange={(isChecked) => write({ trashes: isChecked === true })}
        />
        <Label htmlFor={`${fieldId}-trash`}>{t('trashField')}</Label>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button disabled={isPending} onClick={() => onSave(writing, false)} size="sm" type="button" variant="outline">
          {t('saveDraft')}
        </Button>
        <Button disabled={isPending} onClick={() => onSave(writing, true)} size="sm" type="button">
          {t('saveAndSend')}
        </Button>
      </div>
    </div>
  );
};
