import type { NodeRequest } from '@nestjs/platform-node';

export interface UploadedFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface RequestWithUploadedFile extends NodeRequest {
  file?: UploadedFile;
}
