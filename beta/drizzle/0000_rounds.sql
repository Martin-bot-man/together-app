CREATE TABLE rounds (
  id TEXT PRIMARY KEY,
  host TEXT NOT NULL,
  seats INTEGER NOT NULL,
  ends INTEGER NOT NULL,
  ballots TEXT NOT NULL DEFAULT '{}',
  revision INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX rounds_expiry ON rounds(ends);
