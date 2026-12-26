import { spawnSync } from 'node:child_process';
import { Client } from 'pg';

// The schema every Prisma 7 database reached; a database still owned by Prisma 7 is adopted at this state.
const PRISMA_7_FINAL_STATE_MIGRATION = '20261011T1850_baseline';
// The role the backend runs as, created by docker/db/init/10-app-role.sh.
const APPLICATION_ROLE = 'neuma_app';

const readDatabaseUrl = (): string => {
  const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (url === undefined || url === '') throw new Error('MIGRATION_DATABASE_URL or DATABASE_URL must be set');
  return url;
};

const withClient = async <Answer>(url: string, run: (client: Client) => Promise<Answer>): Promise<Answer> => {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
};

const isUnadoptedPrisma7Database = async (url: string): Promise<boolean> =>
  withClient(url, async (client) => {
    const result = await client.query<{ adopt: boolean }>(
      `SELECT to_regclass('public."_prisma_migrations"') IS NOT NULL
        AND to_regclass('prisma_contract.marker') IS NULL AS "adopt"`,
    );
    return result.rows[0]?.adopt === true;
  });

// The backend checks the database against its contract on first use, and can only warn when it may not read it.
const letApplicationReadSignature = async (url: string): Promise<void> =>
  withClient(url, async (client) => {
    const role = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [APPLICATION_ROLE]);
    if (role.rowCount === 0) return;
    await client.query(`GRANT USAGE ON SCHEMA prisma TO "${APPLICATION_ROLE}"`);
    await client.query(`GRANT SELECT ON prisma.signatures TO "${APPLICATION_ROLE}"`);
  });

const runPrisma = (url: string, args: readonly string[]): void => {
  const result = spawnSync('bunx', ['prisma', ...args, '--db', url], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`prisma ${args.join(' ')} exited with status ${String(result.status)}`);
};

const deployMigrations = async (): Promise<void> => {
  const url = readDatabaseUrl();
  // db sign refuses unless the live schema matches that state exactly, so a half-migrated database stops here.
  if (await isUnadoptedPrisma7Database(url))
    runPrisma(url, ['db', 'sign', '--contract', PRISMA_7_FINAL_STATE_MIGRATION, '--no-advance-ref']);
  runPrisma(url, ['db', 'migrate']);
  await letApplicationReadSignature(url);
};

try {
  await deployMigrations();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Migration deploy failed: ${message}\n`);
  process.exitCode = 1;
}
