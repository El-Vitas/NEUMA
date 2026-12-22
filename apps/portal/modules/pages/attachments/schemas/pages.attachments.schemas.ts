import { z } from 'zod';
import {
  ATTACHMENT_MIME_TYPE_SET,
  IMAGE_ATTACHMENT_MIME_TYPE_PREFIX,
  MAX_ATTACHMENT_SIZE,
} from '../constants/pages.attachments.constants';

export const attachmentIdSchema = z.uuid();

export const attachmentSummarySchema = z.object({
  id: attachmentIdSchema,
  mimeType: z.string().min(1),
  originalFilename: z.string().min(1).max(255),
  size: z.number().int().positive().max(MAX_ATTACHMENT_SIZE),
  uploadedBy: z.string().min(1),
});

export const attachmentUploadSchema = z.object({
  file: z
    .instanceof(File)
    .refine((file) => file.size > 0 && file.size <= MAX_ATTACHMENT_SIZE, 'Invalid file size')
    .refine((file) => ATTACHMENT_MIME_TYPE_SET.has(file.type), 'Invalid file type'),
  pageId: attachmentIdSchema,
});

export const imageUploadFileSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0 && file.size <= MAX_ATTACHMENT_SIZE, 'Invalid file size')
  .refine(
    (file) => file.type.startsWith(IMAGE_ATTACHMENT_MIME_TYPE_PREFIX) && ATTACHMENT_MIME_TYPE_SET.has(file.type),
    'Invalid image type',
  );
