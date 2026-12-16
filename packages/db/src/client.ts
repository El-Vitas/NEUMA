import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract/contract.js';
import contractJson from './contract/contract.json' with { type: 'json' };
import type { NeumaDatabase } from './types/database.types.js';

const contract = contractFromJson<Contract>(contractJson);

/** One per process: it owns the connection pool, so close it on shutdown. */
export const createNeumaDatabase = (url: string): NeumaDatabase => postgres({ contract, url });
