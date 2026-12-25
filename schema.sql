-- Optional: functions/api/ledger.js creates this table on first use.
-- To create it by hand: npx wrangler d1 execute split-bill --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS rows (
  ledger TEXT NOT NULL,
  col    TEXT NOT NULL,
  id     TEXT NOT NULL,
  data   TEXT NOT NULL,
  at     INTEGER NOT NULL,
  PRIMARY KEY (ledger, col, id)
);
