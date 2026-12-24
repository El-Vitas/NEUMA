import { AGENT_RULES_MAX_LENGTH, AGENT_RULES_PAGE_SCOPE_VALUES, type AgentRulesScope } from '@neuma/shared';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class SetPageAgentRulesDto {
  /** Empty, null or absent clears the rules. */
  @IsOptional()
  @IsString()
  @MaxLength(AGENT_RULES_MAX_LENGTH)
  agentRules?: null | string;

  @IsOptional()
  @IsIn([...AGENT_RULES_PAGE_SCOPE_VALUES])
  agentRulesScope?: null | AgentRulesScope;
}
