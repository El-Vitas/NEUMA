import type { ModelAccessor } from '@prisma/orm-postgres/orm-client';
import type postgres from '@prisma/orm-postgres/runtime';
import type { Contract } from '../contract/contract.js';

export type NeumaDatabase = ReturnType<typeof postgres<Contract>>;

export type NeumaModelName = keyof NeumaDatabase['orm']['public'] & string;

/** The argument of a `where` callback on that model, also the one `some` and `none` hand to a relation filter. */
export type ModelFilterScope<ModelName extends NeumaModelName> = ModelAccessor<Contract, ModelName, 'public'>;

export type NeumaTransaction = Parameters<Parameters<NeumaDatabase['transaction']>[0]>[0];
