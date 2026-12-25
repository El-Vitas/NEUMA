import {
  PAGE_PROPOSAL_DECISION,
  PAGE_PROPOSAL_LABEL_MAX_LENGTH,
  PAGE_PROPOSAL_TEXT_MAX_LENGTH,
  PAGE_TITLE_MAX_LENGTH,
  type PageContentJson,
  type PageProposalDecision,
} from '@neuma/shared';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PAGE_PROPOSAL_BLOCK_ID_MAX_LENGTH } from '../constants/page.review.constants';

export class WritePageProposalDto {
  @IsOptional()
  @IsString()
  @MaxLength(PAGE_PROPOSAL_LABEL_MAX_LENGTH)
  label?: string;

  @IsOptional()
  @IsString()
  @MaxLength(PAGE_PROPOSAL_TEXT_MAX_LENGTH)
  reason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(PAGE_TITLE_MAX_LENGTH)
  title?: string;

  /** The whole document the page would have, checked like any other write of content. */
  @IsOptional()
  @IsObject()
  content?: object;

  @IsOptional()
  @IsObject()
  values?: Record<string, PageContentJson>;

  @IsOptional()
  @IsBoolean()
  trashes?: boolean;
}

export class AnswerPageProposalDto {
  @IsIn(Object.values(PAGE_PROPOSAL_DECISION))
  decision!: PageProposalDecision;

  @IsOptional()
  @IsString()
  @MaxLength(PAGE_PROPOSAL_TEXT_MAX_LENGTH)
  comment?: string;

  @IsInt()
  @Min(1)
  revision!: number;
}

export class ApplyPageProposalDto {
  @IsInt()
  @Min(1)
  revision!: number;
}

export class RemarkPageProposalDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(PAGE_PROPOSAL_TEXT_MAX_LENGTH)
  body!: string;

  @IsOptional()
  @IsString()
  @MaxLength(PAGE_PROPOSAL_BLOCK_ID_MAX_LENGTH)
  blockId?: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}
