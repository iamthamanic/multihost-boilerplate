/**
 * SQLite DDL for local projects.
 * Location: src/local/project-schema.ts
 */

export const PROJECT_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
`;
