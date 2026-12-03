import { open, type DB, type QueryResult, type Scalar } from '@op-engineering/op-sqlite';
import { SCHEMA_STATEMENTS } from '@/db/schema';
import { seedDatabase } from '@/db/seed';

export type SqlParam = Scalar;
export type SqlRow = Record<string, Scalar>;

export interface DbExecutor {
  execute: (sql: string, params?: SqlParam[]) => Promise<QueryResult>;
}

let rawDb: DB | null = null;
let testExecutor: DbExecutor | null = null;
let initPromise: Promise<void> | null = null;

function getRawExecutor(): DbExecutor {
  if (testExecutor) {
    return testExecutor;
  }
  if (!rawDb) {
    rawDb = open({ name: 'vocabverse_sqlite.db' });
  }
  return rawDb;
}

export function setDbExecutorForTesting(executor: DbExecutor | null): void {
  testExecutor = executor;
  initPromise = null;
  if (!executor) {
    rawDb = null;
  }
}

export async function ensureDbReady(): Promise<DbExecutor> {
  const executor = getRawExecutor();
  if (!initPromise) {
    initPromise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await executor.execute(stmt);
      }
      await seedDatabase(executor);
    })().catch(err => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return executor;
}

export async function dbExecute(
  sql: string,
  params: SqlParam[] = [],
): Promise<QueryResult> {
  const db = await ensureDbReady();
  return db.execute(sql, params);
}

export async function dbQueryAll<T extends SqlRow = SqlRow>(
  sql: string,
  params: SqlParam[] = [],
): Promise<T[]> {
  const res = await dbExecute(sql, params);
  return (res.rows ?? []) as T[];
}

export async function dbQueryOne<T extends SqlRow = SqlRow>(
  sql: string,
  params: SqlParam[] = [],
): Promise<T | null> {
  const rows = await dbQueryAll<T>(sql, params);
  return rows[0] ?? null;
}

export async function dbTransaction<T>(fn: () => Promise<T>): Promise<T> {
  const db = await ensureDbReady();
  await db.execute('BEGIN TRANSACTION');
  try {
    const result = await fn();
    await db.execute('COMMIT');
    return result;
  } catch (err) {
    try {
      await db.execute('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}
