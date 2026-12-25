import { AGENT_GUIDE_ATTACHMENT_MAX, AGENT_RULES_MAX_LENGTH } from '@neuma/shared';
import { ArrayMaxSize, IsArray, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class SaveSpaceAgentContextDto {
  /** Empty, null or absent leaves the space without rules. */
  @IsOptional()
  @IsString()
  @MaxLength(AGENT_RULES_MAX_LENGTH)
  agentRules?: null | string;

  @IsArray()
  @ArrayMaxSize(AGENT_GUIDE_ATTACHMENT_MAX)
  @IsUUID('all', { each: true })
  guideIds!: string[];
}
