import { z } from 'zod';

export const agentGuideOptionsSchema = z.array(z.object({ id: z.string(), summary: z.string(), title: z.string() }));
