-- Offline provisioning only. Never execute on startup. Budget is the maximum number of calls per UTC day.
BEGIN IMMEDIATE;
CREATE TABLE control (
 id INTEGER PRIMARY KEY CHECK (id=1), region TEXT CHECK(region IN ('cn','international')),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
 budget INTEGER NOT NULL DEFAULT 0 CHECK(budget BETWEEN 0 AND 10),
 salt TEXT NOT NULL
) STRICT;
INSERT INTO control(id,salt) VALUES(1,hex(randomblob(32)));
CREATE TABLE calls (
 ticket TEXT PRIMARY KEY, ts INTEGER NOT NULL, visitor TEXT NOT NULL,
 network TEXT NOT NULL, account TEXT
) STRICT;
COMMIT;
