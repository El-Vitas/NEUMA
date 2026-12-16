import 'dotenv/config';
import { defineConfig as defineOrmConfig, postgres18, postgresDriver } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  orm: defineOrmConfig({
    contract: { path: 'prisma/**/*.prisma', requiredCapabilities: [...postgres18, ...postgresDriver] },
    output: 'src/contract',
    db: { connection: process.env.DATABASE_URL ?? '' },
    migrations: { dir: 'migrations' },
  }),
});
