import initSqlJs from 'sql.js';
import type { DbExecutor, SqlParam } from '@/db/sqlite';
import { ensureDbReady, setDbExecutorForTesting } from '@/db/sqlite';
import { storage } from '@/api/storage';
import { DEMO_USER } from '@/db/seedData';

export async function createSqlJsExecutor(): Promise<DbExecutor> {
  const SQL = await initSqlJs();
  const db = new SQL.Database();

  return {
    async execute(sql: string, params: SqlParam[] = []) {
      const normalizedParams = params.map(p => (p === undefined ? null : p));
      const trimmed = sql.trim().toUpperCase();

      if (trimmed.startsWith('SELECT')) {
        const stmt = db.prepare(sql);
        stmt.bind(normalizedParams as never[]);
        const rows: Record<string, string | number | null>[] = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject() as Record<string, string | number | null>);
        }
        stmt.free();
        return { rows, rowsAffected: 0 };
      }

      db.run(sql, normalizedParams as never[]);
      return {
        rows: [],
        rowsAffected: db.getRowsModified(),
      };
    },
  };
}

export async function setupTestSqliteWithDemoUser(): Promise<void> {
  const executor = await createSqlJsExecutor();
  setDbExecutorForTesting(executor);
  await ensureDbReady();
  await storage.saveSession({
    accessToken: `sqlite-access-${DEMO_USER.id}`,
    refreshToken: `sqlite-refresh-${DEMO_USER.id}`,
    user: {
      id: DEMO_USER.id,
      email: DEMO_USER.email,
      fullName: DEMO_USER.fullName,
      role: 'USER',
    },
  });
}
