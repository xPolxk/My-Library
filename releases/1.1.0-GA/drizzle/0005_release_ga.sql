-- An owner can keep the earlier 1.0 checkpoint and the new GA checkpoint.
CREATE TABLE library_release_ga (
  owner TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  captured_at TEXT NOT NULL,
  item_count INTEGER NOT NULL,
  owned_count INTEGER NOT NULL,
  data TEXT NOT NULL
);
