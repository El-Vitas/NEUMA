import {
  BadRequestException,
  type CallHandler,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-node';
import type { Observable } from 'rxjs';
import {
  FILE_REQUIRED_MESSAGE,
  FILE_TOO_LARGE_ERROR_CODE,
  FILE_TOO_LARGE_MESSAGE,
  MULTIPART_LIMIT_ERROR_CODES,
  MULTIPART_LIMIT_MESSAGE,
  MULTIPART_LIMITS,
  UPLOAD_FIELD_NAME,
} from '../../constants/storage.constants';
import type { RequestWithUploadedFile, UploadedFile } from '../../types/upload-file.types';

const readCauseCode = (error: unknown): string | undefined => {
  if (!(error instanceof Error) || typeof error.cause !== 'object' || error.cause === null) return undefined;
  return 'code' in error.cause && typeof error.cause.code === 'string' ? error.cause.code : undefined;
};

/** Multer reports its limits as one 413 or 400 each; the portal expects the messages the uploads always had. */
const translateUploadError = (error: unknown): unknown => {
  const code = readCauseCode(error);
  if (code === FILE_TOO_LARGE_ERROR_CODE) return new BadRequestException(FILE_TOO_LARGE_MESSAGE);
  if (code !== undefined && MULTIPART_LIMIT_ERROR_CODES.has(code)) {
    return new PayloadTooLargeException(MULTIPART_LIMIT_MESSAGE);
  }
  return error;
};

@Injectable()
export class UploadFileInterceptor extends FileInterceptor(UPLOAD_FIELD_NAME, { limits: MULTIPART_LIMITS }) {
  override async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<RequestWithUploadedFile>();
    try {
      const handled = await super.intercept(context, next);
      if (request.file === undefined) throw new BadRequestException(FILE_REQUIRED_MESSAGE);
      return handled;
    } catch (error) {
      throw translateUploadError(error);
    }
  }
}

export const UploadedFileFromRequest = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UploadedFile => {
    const request = context.switchToHttp().getRequest<RequestWithUploadedFile>();
    if (request.file === undefined) throw new BadRequestException(FILE_REQUIRED_MESSAGE);
    return request.file;
  },
);
