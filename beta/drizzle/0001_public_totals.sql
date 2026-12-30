CREATE TABLE site_visits (id INTEGER PRIMARY KEY, visits INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE waitlist (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  name TEXT NOT NULL,
  interest TEXT NOT NULL,
  country TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
