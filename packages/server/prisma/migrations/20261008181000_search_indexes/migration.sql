-- P5.1 search indexes (PLAN §3.6; D4: the text projection column is
-- `Block.searchableText`, not a separate `text` column).
--
-- What this does:
--   1. `pg_trgm` extension, for forgiving page-title matching.
--   2. Backfills `Block.searchableText` for rows predating server-side
--      writes (P1.4): NULL rows only, extracted from the stored Lexical
--      JSON by recursive descent over every `text` string value.
--   3. `Block.searchTsv`: tsvector GENERATED ALWAYS STORED over
--      `coalesce("searchableText", '')` (NULL-safe) + GIN index.
--      Generated = always in sync, zero app code; Prisma maps the type
--      (`Unsupported("tsvector")`) but manages nothing.
--   4. Trigram GIN index on `Page.title`.
--
-- Rollback (manual; Prisma has no down migrations):
--   DROP INDEX IF EXISTS "Page_title_trgm_idx";
--   DROP INDEX IF EXISTS "Block_searchTsv_idx";
--   ALTER TABLE "Block" DROP COLUMN IF EXISTS "searchTsv";
-- The backfill only filled NULLs, so no data restore is needed.
-- `DROP EXTENSION IF EXISTS pg_trgm` only if nothing else uses it.
--
-- Future `migrate diff` runs may flag the two GIN indexes (raw-SQL-only,
-- not expressible in the Prisma schema); leave them in place.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

UPDATE "Block"
SET "searchableText" = (
  SELECT coalesce(string_agg(value #>> '{}', ' '), '')
  FROM jsonb_path_query("content", '$.**.text') AS value
  WHERE jsonb_typeof(value) = 'string'
)
WHERE "searchableText" IS NULL;

ALTER TABLE "Block"
  ADD COLUMN "searchTsv" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("searchableText", ''))) STORED;

CREATE INDEX "Block_searchTsv_idx" ON "Block" USING GIN ("searchTsv");

CREATE INDEX "Page_title_trgm_idx" ON "Page" USING GIN ("title" gin_trgm_ops);
