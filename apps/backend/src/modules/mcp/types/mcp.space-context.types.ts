import type { Result, UserRole } from '@neuma/shared';
import type { z } from 'zod';
import type {
  spaceAgentContextOutputSchema,
  updateSpaceAgentContextInputSchema,
} from '../schemas/mcp.space-context.schemas';
import type { McpRefusal } from './mcp.collections.types';

export type McpUpdateSpaceAgentContextInput = z.infer<typeof updateSpaceAgentContextInputSchema>;
export type McpSpaceAgentContextOutput = z.infer<typeof spaceAgentContextOutputSchema>;

export interface McpStoredSpaceAgentContext {
  readonly agentRules: null | string;
  readonly guideIds: readonly string[];
}

export interface McpSpaceAgentContext {
  readonly read: (
    spaceId: string,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<Result<McpStoredSpaceAgentContext, McpRefusal>>;
  readonly save: (
    spaceId: string,
    changes: Partial<McpStoredSpaceAgentContext>,
    workspaceId: string,
    userId: string,
    role: UserRole,
  ) => Promise<Result<McpStoredSpaceAgentContext, McpRefusal>>;
}
