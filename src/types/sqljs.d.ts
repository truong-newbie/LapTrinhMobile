declare module 'sql.js' {
  interface SqlStatement {
    bind(params?: unknown[]): boolean;
    step(): boolean;
    getAsObject(): Record<string, string | number | null>;
    free(): boolean;
  }
  interface SqlDatabase {
    prepare(sql: string): SqlStatement;
    run(sql: string, params?: unknown[]): void;
    getRowsModified(): number;
  }
  interface SqlJsStatic {
    Database: new () => SqlDatabase;
  }
  export default function initSqlJs(): Promise<SqlJsStatic>;
}
