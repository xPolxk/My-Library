CREATE TABLE library_release_v1 (
  owner TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  captured_at TEXT NOT NULL,
  item_count INTEGER NOT NULL,
  owned_count INTEGER NOT NULL,
  data TEXT NOT NULL
);
