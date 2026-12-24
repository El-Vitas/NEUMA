import {
  AGENT_GUIDE_ATTACHMENT_MAX,
  AGENT_GUIDE_SUMMARY_MAX_LENGTH,
  AGENT_RULES_PAGE_SCOPE_VALUES,
  type AgentRulesScope,
} from '@neuma/shared';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class SetPageAgentGuideDto {
  /** Empty, null or absent stops the page from being a guide. */
  @IsOptional()
  @IsString()
  @MaxLength(AGENT_GUIDE_SUMMARY_MAX_LENGTH)
  summary?: null | string;
}

export class SetPageAgentGuidesDto {
  @IsArray()
  @ArrayMaxSize(AGENT_GUIDE_ATTACHMENT_MAX)
  @IsUUID(undefined, { each: true })
  guideIds!: string[];

  @IsIn([...AGENT_RULES_PAGE_SCOPE_VALUES])
  scope!: AgentRulesScope;
}
