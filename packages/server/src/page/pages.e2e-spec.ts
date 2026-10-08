import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Pages API e2e (P1.3). Runs against a dedicated `notesdb_test` database
 * (host 7100) so dev data is never touched. One-time setup:
 *
 *   docker exec noteblock-postgres-1 psql -U app -d notesdb -c 'CREATE DATABASE notesdb_test'
 *   DATABASE_URL=postgresql://app:app@localhost:7100/notesdb_test?schema=public pnpm --filter server exec prisma migrate deploy
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://app:app@localhost:7100/notesdb_test?schema=public';

const MISSING_ID = '12345678-1234-4234-8234-123456789012';

type ApiIcon = { type: string; value: string };
type ApiPage = {
  id: string;
  title: string;
  parentId: string | null;
  position: string | null;
  icon: ApiIcon | null;
  archivedAt: string | null;
};
type ApiTreeNode = ApiPage & { hasChildren: boolean };
type ApiDetail = { page: ApiPage; breadcrumb: ApiPage[] };
type ApiBlock = { id: string; type: string; childPageId: string | null };

function bodyOf<T>(response: { body: unknown }): T {
  return response.body as T;
}

describe('Pages API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const api = () => request(app.getHttpServer());

  async function postPage(payload: object): Promise<ApiPage> {
    const res = await api().post('/pages').send(payload).expect(201);
    return bodyOf<ApiPage>(res);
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

  it('creates a root page with a minted position and lists it in the tree', async () => {
    const created = await postPage({ title: 'Root' });

    expect(created.title).toBe('Root');
    expect(created.parentId).toBeNull();
    expect(typeof created.position).toBe('string');
    expect(created.icon).toBeNull();

    const treeRes = await api().get('/pages/tree').expect(200);
    const tree = bodyOf<ApiTreeNode[]>(treeRes);
    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({
      id: created.id,
      title: 'Root',
      hasChildren: false,
    });
  });

  it('creates a root page after legacy backfill positions without 500', async () => {
    // P1.1 backfilled `00000001`-style positions, which are not valid
    // fractional-index keys (user-reported: sidebar create always failed
    // once such rows existed). The server must start a fresh chain.
    await prisma.page.create({
      data: { title: 'Legacy', position: '00000001' },
    });

    const created = await postPage({ title: 'Fresh' });
    expect(typeof created.position).toBe('string');
    expect(created.position).not.toBe('00000001');

    const treeRes = await api().get('/pages/tree').expect(200);
    const tree = bodyOf<ApiTreeNode[]>(treeRes);
    expect(tree.map((node) => node.title)).toEqual(['Legacy', 'Fresh']);
  });

  it('creates a child page with its child_page block in one request', async () => {
    const parent = await postPage({ title: 'Parent' });
    const child = await postPage({ title: 'Child', parentId: parent.id });

    expect(child.parentId).toBe(parent.id);
    expect(child.position).toBeNull();

    // The child_page block exists in the parent (P0.2 route-order proof:
    // /blocks/page/:id is not swallowed by /blocks/:id).
    const blocksRes = await api().get(`/blocks/page/${parent.id}`).expect(200);
    const blocks = bodyOf<ApiBlock[]>(blocksRes);
    const ref = blocks.find((block) => block.type === 'CHILD_PAGE');
    if (!ref) throw new Error('child_page block not created');
    expect(ref.childPageId).toBe(child.id);

    const childrenRes = await api()
      .get(`/pages/${parent.id}/children`)
      .expect(200);
    const children = bodyOf<ApiPage[]>(childrenRes);
    expect(children.map((page) => page.id)).toEqual([child.id]);

    const treeRes = await api().get('/pages/tree').expect(200);
    const tree = bodyOf<ApiTreeNode[]>(treeRes);
    expect(tree[0]).toMatchObject({
      id: parent.id,
      hasChildren: true,
    });
  });

  it('nests three levels with full breadcrumbs and block-ordered children', async () => {
    const root = await postPage({ title: 'Root' });
    const child = await postPage({ title: 'Child', parentId: root.id });
    const grandchild = await postPage({
      title: 'Grandchild',
      parentId: child.id,
    });

    const detailRes = await api().get(`/pages/${grandchild.id}`).expect(200);
    const detail = bodyOf<ApiDetail>(detailRes);
    expect(detail.breadcrumb.map((page) => page.title)).toEqual([
      'Root',
      'Child',
    ]);

    // Second child lands after the first (block order, not creation order).
    const sibling = await postPage({ title: 'Sibling', parentId: root.id });
    const childrenRes = await api()
      .get(`/pages/${root.id}/children`)
      .expect(200);
    const children = bodyOf<ApiPage[]>(childrenRes);
    expect(children.map((page) => page.id)).toEqual([child.id, sibling.id]);
  });

  it('renames, sets icons, and returns breadcrumbs', async () => {
    const parent = await postPage({ title: 'Parent' });
    const child = await postPage({ title: 'Child', parentId: parent.id });

    const updatedRes = await api()
      .patch(`/pages/${child.id}`)
      .send({ title: 'Renamed', iconType: 'EMOJI', iconValue: '🎉' })
      .expect(200);
    const updated = bodyOf<ApiPage>(updatedRes);
    expect(updated.title).toBe('Renamed');
    expect(updated.icon).toEqual({ type: 'EMOJI', value: '🎉' });

    const detailRes = await api().get(`/pages/${child.id}`).expect(200);
    const detail = bodyOf<ApiDetail>(detailRes);
    expect(detail.page.title).toBe('Renamed');
    expect(detail.breadcrumb.map((page) => page.id)).toEqual([parent.id]);
  });

  it('rejects invalid input with 400 and unknown ids with 404', async () => {
    await api().post('/pages').send({}).expect(400);
    await api().post('/pages').send({ title: '   ' }).expect(400);
    await api().post('/pages').send({ title: 42 }).expect(400);
    await api().post('/pages').send({ title: 'X', extra: true }).expect(400);
    await api()
      .post('/pages')
      .send({ title: 'X', iconType: 'IMAGE' })
      .expect(400);
    await api()
      .post('/pages')
      .send({ title: 'X', iconType: 'EMOJI' })
      .expect(400);
    await api()
      .post('/pages')
      .send({ title: 'X', parentId: MISSING_ID })
      .expect(404);

    const root = await postPage({ title: 'Root' });

    await api().patch(`/pages/${root.id}`).send({}).expect(400);
    await api()
      .patch(`/pages/${MISSING_ID}`)
      .send({ title: 'Nope' })
      .expect(404);
    await api().get(`/pages/${MISSING_ID}`).expect(404);
    await api().delete(`/pages/${MISSING_ID}`).expect(404);
    await api().post(`/pages/${MISSING_ID}/restore`).expect(404);
  });

  it('archives and restores a subtree, idempotently', async () => {
    const root = await postPage({ title: 'Root' });
    const mid = await postPage({ title: 'Mid', parentId: root.id });
    const leaf = await postPage({ title: 'Leaf', parentId: mid.id });

    const archivedRes = await api().delete(`/pages/${mid.id}`).expect(200);
    const archived = bodyOf<ApiPage>(archivedRes);
    expect(archived.archivedAt).not.toBeNull();

    // Archived pages vanish from tree and children, but detail still works.
    const treeRes = await api().get('/pages/tree').expect(200);
    const tree = bodyOf<ApiTreeNode[]>(treeRes);
    expect(tree.map((page) => page.id)).toEqual([root.id]);
    const rootChildrenRes = await api()
      .get(`/pages/${root.id}/children`)
      .expect(200);
    expect(bodyOf<ApiPage[]>(rootChildrenRes)).toHaveLength(0);
    const leafDetailRes = await api().get(`/pages/${leaf.id}`).expect(200);
    const leafDetail = bodyOf<ApiDetail>(leafDetailRes);
    expect(leafDetail.page.archivedAt).not.toBeNull();

    // Idempotent re-archive.
    await api().delete(`/pages/${mid.id}`).expect(200);

    const restoredRes = await api()
      .post(`/pages/${mid.id}/restore`)
      .expect(200);
    expect(bodyOf<ApiPage>(restoredRes).archivedAt).toBeNull();
    const leafAfterRes = await api().get(`/pages/${leaf.id}`).expect(200);
    expect(bodyOf<ApiDetail>(leafAfterRes).page.archivedAt).toBeNull();
    const childrenAfterRes = await api()
      .get(`/pages/${root.id}/children`)
      .expect(200);
    expect(bodyOf<ApiPage[]>(childrenAfterRes).map((page) => page.id)).toEqual([
      mid.id,
    ]);
  });
});
