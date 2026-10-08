-- Page hierarchy, icons, archive (P1.1): hybrid nesting model (§3.1).
-- New nullable columns are safe for existing rows; `Page.position` is
-- backfilled below so every pre-existing page keeps a stable top-level order.

-- CreateEnum
CREATE TYPE "PageIconType" AS ENUM ('EMOJI');

-- AlterEnum
ALTER TYPE "BlockType" ADD VALUE 'HEADING_1';
ALTER TYPE "BlockType" ADD VALUE 'HEADING_2';
ALTER TYPE "BlockType" ADD VALUE 'CODE';
ALTER TYPE "BlockType" ADD VALUE 'CHILD_PAGE';

-- AlterTable
ALTER TABLE "Block" ADD COLUMN     "childPageId" TEXT;

-- AlterTable
ALTER TABLE "Page" ADD COLUMN     "archivedAt" TIMESTAMP(3),
ADD COLUMN     "iconType" "PageIconType",
ADD COLUMN     "iconValue" TEXT,
ADD COLUMN     "parentId" TEXT,
ADD COLUMN     "position" TEXT;

-- Backfill `Page.position` for pre-existing rows: zero-padded sequence keys
-- in creation order. These sort before all future fractional-index keys
-- (`fractional-indexing` emits `a0`, `a1`, … and digits sort before letters),
-- preserving creation order among legacy rows. New pages get real fractional
-- keys from P1.3 on.
UPDATE "Page" AS p
SET "position" = ranked.pos
FROM (
  SELECT "id", LPAD(ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, "id" ASC)::TEXT, 8, '0') AS pos
  FROM "Page"
  WHERE "position" IS NULL
) AS ranked
WHERE p."id" = ranked."id";

-- CreateIndex
CREATE UNIQUE INDEX "Block_childPageId_key" ON "Block"("childPageId");

-- CreateIndex
CREATE INDEX "Page_parentId_idx" ON "Page"("parentId");

-- CreateIndex
CREATE INDEX "Page_archivedAt_idx" ON "Page"("archivedAt");

-- AddForeignKey
ALTER TABLE "Page" ADD CONSTRAINT "Page_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Page"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Block" ADD CONSTRAINT "Block_childPageId_fkey" FOREIGN KEY ("childPageId") REFERENCES "Page"("id") ON DELETE CASCADE ON UPDATE CASCADE;
