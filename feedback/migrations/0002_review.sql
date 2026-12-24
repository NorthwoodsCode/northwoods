CREATE TABLE IF NOT EXISTS review_sessions (
  digest TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('link','session')),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS review_expiry ON review_sessions(expires);
