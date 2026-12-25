import { PAGE_APPROVERS_MAX } from '@neuma/shared';
import { ArrayMaxSize, IsArray, IsBoolean, IsISO8601, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SetPageApproversDto {
  @IsArray()
  @ArrayMaxSize(PAGE_APPROVERS_MAX)
  @IsString({ each: true })
  approverIds!: string[];

  /** Omitted or `null` means the verification never expires. */
  @IsOptional()
  @IsISO8601()
  expiresAt?: null | string;
}

export class DecidePageApprovalDto {
  @IsBoolean()
  accepted!: boolean;

  /** The revision that was read, so nobody accepts a text they have not seen. */
  @IsString()
  @IsNotEmpty()
  revision!: string;
}
