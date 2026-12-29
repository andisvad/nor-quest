import { mkdirSync, readFileSync, readdirSync, chmodSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { SchoolBindings, SchoolDatabase, SchoolSqlValue, SchoolStatement } from "./school-database";

class Statement implements SchoolStatement {
  readonly database: DatabaseSync;
  readonly sql: string;
  readonly parameters: SchoolSqlValue[];
  constructor(database: DatabaseSync, sql: string, parameters: SchoolSqlValue[] = []) {
    this.database = database; this.sql = sql; this.parameters = parameters;
  }
  bind(...values: SchoolSqlValue[]) { return new Statement(this.database, this.sql, values); }
  async first<T>() { return (this.database.prepare(this.sql).get(...this.parameters) ?? null) as T | null; }
  async all<T>() { return { results: this.database.prepare(this.sql).all(...this.parameters) as T[] }; }
  async run() { return this.execute(); }
  execute() { return this.database.prepare(this.sql).run(...this.parameters); }
}
export function openSchoolDatabase(filename: string, migrationsDirectory: string): SchoolDatabase {
  if (!isAbsolute(filename)) throw new Error("NOR_QUEST_DB_PATH must be an absolute path outside the web root");
  mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(filename);
  chmodSync(filename, 0o600);
  database.exec("PRAGMA busy_timeout=10000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;");
  database.exec("BEGIN IMMEDIATE");
  try {
    database.exec("CREATE TABLE IF NOT EXISTS nor_quest_migrations (name TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
    const migrations = readdirSync(migrationsDirectory).filter(name => /^\d+.*\.sql$/.test(name)).sort();
    if (!migrations.length) throw new Error("No database migrations found");
    for (const name of migrations) {
      if (database.prepare("SELECT name FROM nor_quest_migrations WHERE name=?").get(name)) continue;
      database.exec(readFileSync(resolve(migrationsDirectory, name), "utf8"));
      database.prepare("INSERT INTO nor_quest_migrations(name) VALUES(?)").run(name);
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    database.close();
    throw error;
  }
  return {
    prepare(sql) { return new Statement(database, sql); },
    async batch(statements) {
      database.exec("BEGIN IMMEDIATE");
      try {
        const results = statements.map(statement => {
          if (!(statement instanceof Statement) || statement.database !== database) throw new Error("Invalid batch statement");
          return statement.execute();
        });
        database.exec("COMMIT");
        return results;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

let database: SchoolDatabase | undefined;
export const bindings: SchoolBindings = {
  get DB() {
    const filename = process.env.NOR_QUEST_DB_PATH;
    if (!filename) return undefined;
    database ??= openSchoolDatabase(filename, resolve(process.env.NOR_QUEST_MIGRATIONS_DIR ?? "drizzle"));
    return database;
  },
  get NOR_QUEST_SETUP_TOKEN() { return process.env.NOR_QUEST_SETUP_TOKEN; },
  get publicOrigin() {
    const value = process.env.NOR_QUEST_PUBLIC_ORIGIN;
    // Do not trust a client-supplied forwarded host/protocol on a shared server.
    if (!value) return undefined;
    const url = new URL(value);
    if (url.protocol !== "https:" && !["localhost","127.0.0.1","[::1]"].includes(url.hostname)) throw new Error("Production origin must use HTTPS");
    if (url.origin !== value) throw new Error("Set NOR_QUEST_PUBLIC_ORIGIN to an origin without a trailing slash");
    return url.origin;
  },
  cloudflare: false,
};
