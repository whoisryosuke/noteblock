import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://app:app@localhost:7100/notesdb_test?schema=public';

type ApiBlock = {
  id: string;
  type: string;
  childPageId: string | null;
  searchableText: string | null;
  order: string;
};

type ApiPage = {
  id: string;
  archivedAt: string | null;
};

function bodyOf<T>(response: { body: unknown }): T {
  return response.body as T;
}

const paragraph = (text: string) => ({
  type: 'custom-paragraph',
  version: 1,
  children: [{ type: 'text', version: 1, text }],
});

describe('Blocks API child_page lifecycle (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const api = () => request(app.getHttpServer());

  async function postPage(title: string, parentId?: string): Promise<ApiPage> {
    const res = await api()
      .post('/pages')
      .send(parentId ? { title, parentId } : { title })
      .expect(201);
    return bodyOf<ApiPage>(res);
  }

  async function upsertBlock(payload: object, status = 200): Promise<ApiBlock> {
    const res = await api().post('/blocks/upsert').send(payload).expect(status);
    return bodyOf<ApiBlock>(res);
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

  it('writes searchableText on every upsert, per block type', async () => {
    const page = await postPage('Doc');
    const cases: Array<{
      type: string;
      content: unknown;
      childPageId?: string;
      expected: string;
    }> = [
      {
        type: 'PARAGRAPH',
        content: {
          type: 'custom-paragraph',
          version: 1,
          children: [
            { type: 'text', version: 1, text: 'Hello ' },
            { type: 'text', version: 1, text: 'world', format: 1 },
          ],
        },
        expected: 'Hello world',
      },
      {
        type: 'HEADING_1',
        content: paragraph('Big title'),
        expected: 'Big title',
      },
      {
        type: 'HEADING_2',
        content: paragraph('Subtitle'),
        expected: 'Subtitle',
      },
      {
        type: 'QUOTE',
        content: {
          type: 'custom-quote',
          children: [paragraph('First'), paragraph('Second')],
        },
        expected: 'First\nSecond',
      },
      {
        type: 'CALLOUT',
        content: paragraph('Take note'),
        expected: 'Take note',
      },
      {
        type: 'CODE',
        content: {
          type: 'custom-code',
          children: [
            { type: 'code-highlight', text: 'const a = 1;' },
            { type: 'linebreak' },
            { type: 'code-highlight', text: 'const b = 2;' },
          ],
        },
        expected: 'const a = 1;\nconst b = 2;',
      },
    ];

    let n = 0;
    for (const [index, item] of cases.entries()) {
      n += 1;
      const saved = await upsertBlock({
        id: `block-${index}`,
        pageId: page.id,
        type: item.type,
        content: item.content,
        order: `a${n}`,
      });
      expect(saved.searchableText).toBe(item.expected);
    }
    expect(n).toBe(cases.length);
  });

  it('rejects unknown and legacy block types with 400', async () => {
    const page = await postPage('Doc');

    await api()
      .post('/blocks/upsert')
      .send({
        id: 'bad-1',
        pageId: page.id,
        type: 'NOPE',
        content: paragraph('x'),
        order: 'a0',
      })
      .expect(400);

    // Valid Prisma enum value, but dormant in v1 (not in the registry).
    await api()
      .post('/blocks/upsert')
      .send({
        id: 'bad-2',
        pageId: page.id,
        type: 'LIST',
        content: paragraph('x'),
        order: 'a0',
      })
      .expect(400);

    // CHILD_PAGE without a target.
    await api()
      .post('/blocks/upsert')
      .send({
        id: 'bad-3',
        pageId: page.id,
        type: 'CHILD_PAGE',
        content: { type: 'custom-child-page', version: 1 },
        order: 'a0',
      })
      .expect(400);

    // Non-child block carrying a link.
    await api()
      .post('/blocks/upsert')
      .send({
        id: 'bad-4',
        pageId: page.id,
        type: 'PARAGRAPH',
        content: paragraph('x'),
        order: 'a0',
        childPageId: 'whatever',
      })
      .expect(400);
  });

  it('archives on child_page removal and restores on re-add', async () => {
    const parent = await postPage('Parent');
    const child = await postPage('Child', parent.id);

    // POST /pages with parentId already embedded the child (unique link).
    const parentBlocksRes = await api()
      .get(`/blocks/page/${parent.id}`)
      .expect(200);
    const autoLink = bodyOf<ApiBlock[]>(parentBlocksRes).find(
      (block) => block.type === 'CHILD_PAGE',
    );
    if (!autoLink) throw new Error('child_page block not created');
    expect(autoLink.childPageId).toBe(child.id);

    // Removing the block archives the subtree and deletes the row.
    await api().delete(`/blocks/${autoLink.id}`).expect(200);
    await api().get(`/blocks/${autoLink.id}`).expect(404);

    const detailRes = await api().get(`/pages/${child.id}`).expect(200);
    expect(bodyOf<{ page: ApiPage }>(detailRes).page.archivedAt).not.toBeNull();

    const childrenRes = await api()
      .get(`/pages/${parent.id}/children`)
      .expect(200);
    expect(bodyOf<ApiPage[]>(childrenRes)).toHaveLength(0);

    // Re-adding (same id = undo, or a fresh id) restores the target.
    await upsertBlock({
      id: autoLink.id,
      pageId: parent.id,
      type: 'CHILD_PAGE',
      content: {
        type: 'custom-child-page',
        version: 1,
        childPageId: child.id,
      },
      order: 'a0',
      childPageId: child.id,
    });

    const afterRes = await api().get(`/pages/${child.id}`).expect(200);
    expect(bodyOf<{ page: ApiPage }>(afterRes).page.archivedAt).toBeNull();

    // Delete once more, re-add under a fresh id — also restores.
    await api().delete(`/blocks/${autoLink.id}`).expect(200);
    await upsertBlock({
      id: 'link-fresh',
      pageId: parent.id,
      type: 'CHILD_PAGE',
      content: {
        type: 'custom-child-page',
        version: 1,
        childPageId: child.id,
      },
      order: 'a1',
      childPageId: child.id,
    });
    const afterFreshRes = await api().get(`/pages/${child.id}`).expect(200);
    expect(bodyOf<{ page: ApiPage }>(afterFreshRes).page.archivedAt).toBeNull();
  });

  it('archives the old target when a link is retargeted or unlinked', async () => {
    const parent = await postPage('Parent');
    const first = await postPage('First', parent.id);
    // A root page has no link yet, so it can take over an existing one.
    const second = await postPage('Second');

    const blocksRes = await api().get(`/blocks/page/${parent.id}`).expect(200);
    const link = bodyOf<ApiBlock[]>(blocksRes).find(
      (block) => block.type === 'CHILD_PAGE' && block.childPageId === first.id,
    );
    if (!link) throw new Error('child_page block not created');

    // Retarget to another page: old target archives, new target stays live.
    await upsertBlock({
      id: link.id,
      pageId: parent.id,
      type: 'CHILD_PAGE',
      content: { type: 'custom-child-page', version: 1 },
      order: 'a0',
      childPageId: second.id,
    });

    const firstRes = await api().get(`/pages/${first.id}`).expect(200);
    expect(bodyOf<{ page: ApiPage }>(firstRes).page.archivedAt).not.toBeNull();
    const secondRes = await api().get(`/pages/${second.id}`).expect(200);
    expect(bodyOf<{ page: ApiPage }>(secondRes).page.archivedAt).toBeNull();

    // Convert the block away from CHILD_PAGE: target archives.
    await api()
      .patch(`/blocks/${link.id}`)
      .send({ type: 'PARAGRAPH', content: paragraph('now plain') })
      .expect(200);
    const secondAfterRes = await api().get(`/pages/${second.id}`).expect(200);
    expect(
      bodyOf<{ page: ApiPage }>(secondAfterRes).page.archivedAt,
    ).not.toBeNull();

    // Deleting an unknown block is 404, not 500.
    await api().delete('/blocks/does-not-exist').expect(404);
  });
});
