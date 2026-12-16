'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { ATTACHMENT_MIME_TYPES, MAX_ATTACHMENT_SIZE } from '../constants/pages.attachments.constants';
import { usePagesAttachmentUpload } from '../hooks/use.pages.attachment.upload';
import { formatAttachmentSize } from '../lib/pages.attachments.lib';
import type { AttachmentSummary } from '../types/pages.attachments.types';
import { PagesAttachmentsUploadProgress } from './pages.attachments.upload.progress';

interface IProps {
  readonly onUploaded: (attachment: AttachmentSummary) => void;
  readonly pageId: string;
}

export const PagesAttachmentsUpload = ({ onUploaded, pageId }: IProps) => {
  const t = useTranslations('pages.attachments');
  const tPanel = useTranslations('pages.attachmentsPanel');
  const locale = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedFileRef = useRef<File | undefined>(undefined);
  const { clearError, error, isPending, retry, upload } = usePagesAttachmentUpload({
    onUploaded: (attachment) => {
      if (inputRef.current !== null) inputRef.current.value = '';
      selectedFileRef.current = undefined;
      onUploaded(attachment);
    },
    pageId,
  });
  const refusalKey = error === 'invalid' ? 'validationError' : 'uploadError';
  const errorMessage =
    error === 'tooLarge'
      ? tPanel('fileTooLarge', { limit: formatAttachmentSize(MAX_ATTACHMENT_SIZE, locale) })
      : t(refusalKey);

  return (
    <div className="space-y-2">
      <label className="text-status-muted block text-sm" htmlFor="page-attachment">
        {t('selectFile')}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          accept={ATTACHMENT_MIME_TYPES.join(',')}
          aria-describedby={error === null ? 'page-attachment-help' : 'page-attachment-help page-attachment-error'}
          aria-invalid={error !== null}
          className="border-border bg-background min-h-11 min-w-0 flex-1 border p-2 text-sm"
          disabled={isPending}
          id="page-attachment"
          onChange={(event) => {
            selectedFileRef.current = event.currentTarget.files?.[0];
            clearError();
          }}
          ref={inputRef}
          type="file"
        />
        <button
          className="border-border text-foreground hover:bg-muted focus-visible:ring-ring min-h-11 border px-3 text-xs focus-visible:ring-2 disabled:opacity-50"
          disabled={isPending}
          onClick={() => upload(selectedFileRef.current)}
          type="button"
        >
          {isPending ? t('uploading') : t('upload')}
        </button>
      </div>
      {isPending && <PagesAttachmentsUploadProgress />}
      {error !== null && (
        <div className="flex items-center gap-2" id="page-attachment-error">
          <p className="text-destructive text-xs" role="alert">
            {errorMessage}
          </p>
          {error === 'request' && (
            <button
              className="text-foreground hover:text-primary focus-visible:ring-ring min-h-11 px-2 text-xs underline underline-offset-4 focus-visible:ring-2"
              disabled={isPending}
              onClick={retry}
              type="button"
            >
              {t('upload')}
            </button>
          )}
        </div>
      )}
      <p className="text-muted-foreground text-xs" id="page-attachment-help">
        {t('fileHelp')}
      </p>
    </div>
  );
};
