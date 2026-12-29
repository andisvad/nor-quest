export type SchoolSqlValue = string | number | null;
export interface SchoolStatement {
  bind(...values: SchoolSqlValue[]): SchoolStatement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface SchoolDatabase {
  prepare(sql: string): SchoolStatement;
  batch(statements: SchoolStatement[]): Promise<unknown>;
}
export interface SchoolBindings {
  readonly DB?: SchoolDatabase;
  readonly NOR_QUEST_SETUP_TOKEN?: string;
  readonly publicOrigin?: string;
  readonly cloudflare?: boolean;
}
