import { Injectable } from '@nestjs/common';
import {
  buildTsQuery,
  SEARCH_MAX_PAGES,
  SEARCH_MAX_SNIPPETS,
  tokenizeSearchQuery,
  type SearchHit,
} from 'shared/search';
import { toPageIcon, toPageSummary } from 'shared/pages';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Search over page titles (trigram) and block text (FTS), grouped by page
 * (P5.2). All SQL lives here; every value travels as a bound parameter —
 * the `tsquery` string is built from sanitized word tokens only
 * (`tokenizeSearchQuery`), so user input can never break out of it.
 * Archived pages never match.
 */
@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(rawQuery: unknown): Promise<SearchHit[]> {
    const query = typeof rawQuery === 'string' ? rawQuery : '';
    if (query.trim().length === 0) {
      return this.recentPages();
    }
    const tokens = tokenizeSearchQuery(query);
    if (tokens.length === 0) {
      return [];
    }
    const tsquery = buildTsQuery(tokens) as string;
    const rows = await this.prisma.$queryRaw<SearchRow[]>`
      WITH q AS (SELECT to_tsquery('english', ${tsquery}) AS cq),
      ranked_blocks AS (
        SELECT
          b."pageId",
          ts_headline(
            'english',
            b."searchableText",
            (SELECT cq FROM q),
            'StartSel=<mark>, StopSel=</mark>, MaxWords=24, MinWords=8, ShortWord=3'
          ) AS snippet,
          ts_rank(b."searchTsv", (SELECT cq FROM q)) AS rank,
          ROW_NUMBER() OVER (
            PARTITION BY b."pageId"
            ORDER BY ts_rank(b."searchTsv", (SELECT cq FROM q)) DESC, b."order"
          ) AS rn
        FROM "Block" b
        JOIN "Page" p ON p."id" = b."pageId"
        WHERE p."archivedAt" IS NULL
          AND b."searchTsv" @@ (SELECT cq FROM q)
      ),
      title_hits AS (
        SELECT p."id"
        FROM "Page" p
        WHERE p."archivedAt" IS NULL
          AND EXISTS (
            SELECT 1
            FROM unnest(${tokens}::text[]) AS t(token)
            WHERE p."title" ILIKE '%' || t.token || '%'
          )
      )
      SELECT
        p."id",
        p."title",
        p."parentId",
        p."position",
        p."archivedAt",
        p."updatedAt",
        p."iconType",
        p."iconValue",
        (th."id" IS NOT NULL) AS "titleMatch",
        COALESCE(
          (
            SELECT array_agg(rb.snippet ORDER BY rb.rn)
            FROM ranked_blocks rb
            WHERE rb."pageId" = p."id" AND rb.rn <= ${SEARCH_MAX_SNIPPETS}
          ),
          '{}'
        ) AS snippets
      FROM "Page" p
      LEFT JOIN title_hits th ON th."id" = p."id"
      WHERE p."archivedAt" IS NULL
        AND (
          th."id" IS NOT NULL
          OR EXISTS (
            SELECT 1 FROM ranked_blocks rb WHERE rb."pageId" = p."id"
          )
        )
      ORDER BY
        (th."id" IS NOT NULL) DESC,
        (
          SELECT max(rb.rank) FROM ranked_blocks rb WHERE rb."pageId" = p."id"
        ) DESC NULLS LAST,
        p."updatedAt" DESC
      LIMIT ${SEARCH_MAX_PAGES}
    `;
    return rows.map((row): SearchHit => ({
      page: {
        id: row.id,
        title: row.title,
        parentId: row.parentId,
        position: row.position,
        archivedAt: row.archivedAt,
        updatedAt: row.updatedAt,
        icon: toPageIcon({ iconType: row.iconType, iconValue: row.iconValue }),
      },
      titleMatch: row.titleMatch,
      snippets: row.snippets,
    }));
  }

  /** Empty query: the most recently updated visible pages, same shape. */
  private async recentPages(): Promise<SearchHit[]> {
    const pages = await this.prisma.page.findMany({
      where: { archivedAt: null },
      orderBy: { updatedAt: 'desc' },
      take: SEARCH_MAX_PAGES,
    });
    return pages.map((page): SearchHit => ({
      page: toPageSummary(page),
      titleMatch: false,
      snippets: [],
    }));
  }
}

type SearchRow = {
  id: string;
  title: string;
  parentId: string | null;
  position: string | null;
  archivedAt: Date | null;
  updatedAt: Date;
  iconType: 'EMOJI' | null;
  iconValue: string | null;
  titleMatch: boolean;
  snippets: string[];
};
