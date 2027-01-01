CREATE TABLE trial_snapshots (
 owner TEXT NOT NULL,
 revision INTEGER NOT NULL,
 data TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 PRIMARY KEY (owner, revision)
);
