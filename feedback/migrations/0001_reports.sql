CREATE TABLE IF NOT EXISTS reports (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  submitted INTEGER NOT NULL DEFAULT (unixepoch()),
  category TEXT NOT NULL CHECK(category IN ('General','Bug','Suggestion')),
  rating INTEGER CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  build TEXT NOT NULL,
  mode TEXT NOT NULL,
  area TEXT NOT NULL,
  renderer TEXT NOT NULL,
  graphics TEXT NOT NULL,
  controls TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New','Investigating','Planned','Fixed','Dismissed')),
  issue TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS reports_submitted ON reports(submitted);
