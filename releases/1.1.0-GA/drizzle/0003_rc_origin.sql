CREATE TABLE rc_origin (
  slot INTEGER PRIMARY KEY,
  source_revision INTEGER NOT NULL,
  book_count INTEGER NOT NULL,
  received_at TEXT NOT NULL,
  recipient TEXT NOT NULL,
  claimed_by TEXT,
  receipt TEXT NOT NULL,
  data TEXT NOT NULL
);
