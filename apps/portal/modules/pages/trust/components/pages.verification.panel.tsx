'use client';

import type { PageVerificationStatus } from '@neuma/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useId, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/shared/components/ui/popover';
import { APP_TIME_ZONE } from '@/shared/constants/date.constants';
import { callAction, isActionSuccess } from '@/shared/lib/action-result';
import { PagesPropertiesPersonField } from '../../collections/components/pages.properties.person-field';
import type { PagePersonOption } from '../../collections/types/pages.schema.types';
import { PagesMetadataRow } from '../../components/pages.metadata.row';
import { setPageOwnerAction } from '../../server/actions/pages.owner.actions';
import type { PageAuthor, PageSummary } from '../../types/pages.types';
import { usePageReview } from '../hooks/pages.review.hooks';
import { fromVerificationExpiryInputValue, toVerificationExpiryInputValue } from '../lib/pages.verification.lib';
import { setPageVerificationAction } from '../server/actions/pages.verification.actions';
import type { PageVerificationChange } from '../types/pages.verification.types';
import { PagesReviewConfirm } from './pages.review.confirm';
import { PagesReviewHistory } from './pages.review.history';
import { PagesReviewSection } from './pages.review.section';
import { PagesVerificationBadge } from './pages.verification.badge';

interface IProps {
  readonly canEdit: boolean;
  readonly onOwnerChange: (owner: null | PageAuthor) => void;
  readonly onVerificationChange: (fields: PageVerificationChange) => void;
  readonly owner: null | PageAuthor;
  readonly pageId: string;
  readonly personOptions: readonly PagePersonOption[];
  readonly shownAt: Date | null;
  readonly shownTitle: string;
  readonly spaceId: string;
  readonly status: PageVerificationStatus;
  readonly verificationExpiresAt: Date | null;
  readonly verifiedAt: Date | null;
  readonly verifiedBy: null | PageAuthor;
}

export const PagesVerificationPanel = ({
  canEdit,
  onOwnerChange,
  onVerificationChange,
  owner,
  pageId,
  personOptions,
  shownAt,
  shownTitle,
  spaceId,
  status,
  verificationExpiresAt,
  verifiedAt,
  verifiedBy,
}: IProps) => {
  const t = useTranslations('pages.verification');
  const ownerT = useTranslations('pages.owner');
  const format = useFormatter();
  const [isPending, startTransition] = useTransition();
  const [expiryInput, setExpiryInput] = useState(() => toVerificationExpiryInputValue(verificationExpiresAt));
  const ownerFieldId = useId();
  const approvers = usePageReview({ onVerificationChange, pageId, shownAt, shownTitle, spaceId });
  const hasApprovers = (approvers.review?.approvers.length ?? 0) > 0;
  /** Until the approvers are read, nothing says whether the seal may be given or taken by hand. */
  const isSealBlocked = isPending || approvers.review === null;
  const [isConfirmingUnverify, setIsConfirmingUnverify] = useState(false);

  const formatMoment = (moment: Date): string =>
    format.dateTime(moment, { dateStyle: 'medium', timeStyle: 'short', timeZone: APP_TIME_ZONE });

  const verify = (): void => {
    startTransition(async () => {
      const result = await callAction(() =>
        setPageVerificationAction({
          expiresAt: fromVerificationExpiryInputValue(expiryInput),
          pageId,
          spaceId,
          verified: true,
        }),
      );
      if (!isActionSuccess<PageSummary>(result)) {
        toast.error(t('error'));
        return;
      }
      onVerificationChange({
        verificationExpiresAt: result.data.verificationExpiresAt ?? null,
        verifiedAt: result.data.verifiedAt ?? null,
        verifiedBy: result.data.verifiedBy ?? null,
      });
      toast.success(t('verified'));
    });
  };

  const askToUnverify = (): void => {
    if (hasApprovers) {
      setIsConfirmingUnverify(true);
      return;
    }
    unverify();
  };

  const unverify = (): void => {
    setIsConfirmingUnverify(false);
    startTransition(async () => {
      const result = await callAction(() => setPageVerificationAction({ pageId, spaceId, verified: false }));
      if (!isActionSuccess<PageSummary>(result)) {
        toast.error(t('error'));
        return;
      }
      setExpiryInput('');
      onVerificationChange({ verificationExpiresAt: null, verifiedAt: null, verifiedBy: null });
      // Taking the seal off takes the approvers off with it.
      approvers.load();
      toast.success(t('unverified'));
    });
  };

  const changeOwner = (nextOwnerId: string): void => {
    startTransition(async () => {
      const result = await callAction(() =>
        setPageOwnerAction({ ownerId: nextOwnerId === '' ? null : nextOwnerId, pageId, spaceId }),
      );
      if (!isActionSuccess<PageSummary>(result)) {
        toast.error(ownerT('error'));
        return;
      }
      onOwnerChange(result.data.owner ?? null);
      toast.success(ownerT('changed'));
    });
  };

  return (
    <Popover onOpenChange={(isOpen) => isOpen && approvers.load()}>
      <PopoverTrigger className="hover:bg-muted min-h-11 rounded-none px-2" disabled={isPending} type="button">
        <PagesVerificationBadge status={status} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-(--radix-popover-content-available-height) w-[min(20rem,calc(100vw-1rem))] space-y-3 overflow-y-auto"
        collisionPadding={8}
      >
        <PopoverHeader>
          <PopoverTitle>{t('title')}</PopoverTitle>
        </PopoverHeader>
        {verifiedAt !== null && (
          <>
            <PagesMetadataRow label={t('verifiedByLabel')} labelId="page-verification-by">
              {verifiedBy?.name ?? t('unknownVerifier')}
            </PagesMetadataRow>
            <PagesMetadataRow label={t('verifiedAtLabel')} labelId="page-verification-at">
              {formatMoment(verifiedAt)}
            </PagesMetadataRow>
          </>
        )}
        {canEdit && (
          <div className="space-y-2">
            <label className="text-muted-foreground text-sm" htmlFor="page-verification-expiry">
              {t('expiryLabel')}
            </label>
            <Input
              disabled={isPending}
              id="page-verification-expiry"
              onChange={(event) => setExpiryInput(event.target.value)}
              type="date"
              value={expiryInput}
            />
            {/* With approvers the seal comes from their answers, so it cannot be given by hand. */}
            <div className="flex justify-end gap-2">
              {status !== 'UNVERIFIED' && (
                <Button disabled={isSealBlocked} onClick={askToUnverify} size="sm" type="button" variant="outline">
                  {t('unverify')}
                </Button>
              )}
              {!hasApprovers && (
                <Button disabled={isSealBlocked} onClick={verify} size="sm" type="button">
                  {status === 'UNVERIFIED' ? t('verify') : t('reVerify')}
                </Button>
              )}
            </div>
            {isConfirmingUnverify && (
              <PagesReviewConfirm
                isPending={isPending}
                onCancel={() => setIsConfirmingUnverify(false)}
                onConfirm={unverify}
              />
            )}
          </div>
        )}
        {approvers.review !== null && (
          <PagesReviewSection
            isOutdated={approvers.isOutdated}
            isPending={approvers.isPending}
            key={approvers.review.approvers.map((approver) => approver.userId).join()}
            onDecide={approvers.decide}
            onSave={approvers.save}
            personOptions={personOptions}
            review={approvers.review}
          />
        )}
        <PagesReviewHistory events={approvers.history} />
        <div className="space-y-2">
          <span className="text-muted-foreground text-sm" id={ownerFieldId}>
            {ownerT('label')}
          </span>
          <PagesPropertiesPersonField
            ariaLabelledBy={ownerFieldId}
            clearLabel={ownerT('none')}
            disabled={!canEdit || isPending}
            fieldId="page-owner-field"
            onChange={changeOwner}
            options={personOptions}
            placeholder={ownerT('placeholder')}
            value={owner?.id ?? ''}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};
