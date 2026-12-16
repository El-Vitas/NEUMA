import type { not } from '@neuma/db';

export type { ModelFilterScope } from '@neuma/db';

export type FilterCondition = ReturnType<typeof not>;
