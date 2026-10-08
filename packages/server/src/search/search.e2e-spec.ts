import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';
import type { SearchHit } from 'shared/search';

/**
 * Search endpoint e2e (P5.2). Same `notesdb_test` harness as the pages and
 * blocks suites (truncated before each test).
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://app:app@localhost:7100/notesdb_test?schema=public';

function bodyOf<T>(response: { body: unknown }): T {
  return response.body as T;
}

describe('Search API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const api = () => request(app.getHttpServer());

  async function search(q: string): Promise<SearchHit[]> {
    const res = await api().get('/search').query({ q }).expect(200);
    return bodyOf<SearchHit[]>(res);
  }

  async function seedPage(title: string, texts: string[] = []) {
    const page = await prisma.page.create({ data: { title } });
    for (const [index, text] of texts.entries()) {
      await prisma.block.create({
        data: {
          pageId: page.id,
          type: 'PARAGRAPH',
          content: {},
          order: `a${index}`,
          searchableText: text,
        },
      });
    }
    return page;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    // Static statement, no user input.
    await prisma.$executeRawUnsafe(
      'TRUNCATE "Block", "Page", "Folder" CASCADE',
    );
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  it('matches page titles with titleMatch set', async () => {
    await seedPage('Quarterly Planning');
    await seedPage('Unrelated notes', ['nothing relevant here']);

    const hits = await search('quarterly');
    expect(hits).toHaveLength(1);
    expect(hits[0].page.title).toBe('Quarterly Planning');
    expect(hits[0].titleMatch).toBe(true);
  });

  it('matches block content with highlighted snippets', async () => {
    await seedPage('Random page', ['quarterly budget review and roadmap']);
    await seedPage('Other', ['nothing relevant here']);

    const hits = await search('budget');
    expect(hits).toHaveLength(1);
    expect(hits[0].page.title).toBe('Random page');
    expect(hits[0].titleMatch).toBe(false);
    expect(hits[0].snippets.length).toBeGreaterThan(0);
    expect(hits[0].snippets[0]).toContain('<mark>');
  });

  it('returns both kinds with title matches first', async () => {
    await seedPage('Zebra facts');
    await seedPage('Budget overview', ['zebra migration patterns']);

    const hits = await search('zebra');
    expect(hits).toHaveLength(2);
    expect(hits[0].page.title).toBe('Zebra facts');
    expect(hits[0].titleMatch).toBe(true);
    expect(hits[1].page.title).toBe('Budget overview');
    expect(hits[1].titleMatch).toBe(false);
  });

  it('prefix-matches the last token', async () => {
    await seedPage('Plans', ['roadmap planning session']);

    const hits = await search('roadm');
    expect(hits).toHaveLength(1);
    expect(hits[0].page.title).toBe('Plans');
  });

  it('excludes archived pages', async () => {
    const page = await seedPage('Archived plans', ['archived content here']);
    await prisma.page.update({
      where: { id: page.id },
      data: { archivedAt: new Date() },
    });

    expect(await search('archived')).toEqual([]);
  });

  it('caps snippets per page', async () => {
    const page = await prisma.page.create({ data: { title: 'Capped' } });
    for (let index = 0; index < 5; index++) {
      await prisma.block.create({
        data: {
          pageId: page.id,
          type: 'PARAGRAPH',
          content: {},
          order: `a${index}`,
          searchableText: `capped keyword block number ${index}`,
        },
      });
    }

    const hits = await search('capped');
    expect(hits).toHaveLength(1);
    expect(hits[0].snippets.length).toBeLessThanOrEqual(3);
    expect(hits[0].snippets.length).toBeGreaterThan(0);
  });

  it('handles special characters without error', async () => {
    await seedPage("O'Brien notes", ['C++ (quoted) "stuff"']);

    for (const q of [`O'Brien`, 'C++', '"quoted" (stuff)', '!!!']) {
      const res = await api().get('/search').query({ q }).expect(200);
      expect(Array.isArray(bodyOf(res))).toBe(true);
    }
  });

  it('survives a SQL-injection attempt with data intact', async () => {
    await seedPage('Safe page', ['safe content']);
    const before = await prisma.page.count();

    const hits = await search(`'; DROP TABLE "Page"; --`);
    expect(Array.isArray(hits)).toBe(true);
    expect(await prisma.page.count()).toBe(before);
  });

  it('returns recent pages for an empty query', async () => {
    await seedPage('Older page');
    // Distinct timestamps for a deterministic order.
    await new Promise((resolve) => setTimeout(resolve, 10));
    await seedPage('Newer page');

    const hits = await search('');
    expect(hits.map((hit) => hit.page.title)).toEqual([
      'Newer page',
      'Older page',
    ]);
    for (const hit of hits) {
      expect(hit.titleMatch).toBe(false);
      expect(hit.snippets).toEqual([]);
    }
  });
});
