import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BlockType, Page, Prisma } from 'shared';
import {
  CreatePageSchema,
  resolvePageIcon,
  toPageSummary,
  UpdatePageSchema,
  type CreatePageDto,
  type IconInput,
  type PageIcon,
  type PageSummary,
  type PageTreeNode,
} from 'shared/pages';
import { generateKeyBetween } from 'fractional-indexing';
import { PrismaService } from 'src/prisma/prisma.service';
import { parseOrThrow } from './validation';

type PageWithId = Pick<Page, 'id'>;

@Injectable()
export class PagesService {
  constructor(private prisma: PrismaService) {}

  /** Legacy list used by the current sidebar; prefer getTree (P3.1). */
  async pages(params: {
    skip?: number;
    take?: number;
    cursor?: Prisma.PageWhereUniqueInput;
    where?: Prisma.PageWhereInput;
    orderBy?: Prisma.PageOrderByWithRelationInput;
  }): Promise<Page[]> {
    const { skip, take, cursor, where, orderBy } = params;
    return this.prisma.page.findMany({
      skip,
      take,
      cursor,
      where,
      orderBy,
    });
  }

  /** Top-level visible pages with a hasChildren flag (§3.1 ordering). */
  async getTree(): Promise<PageTreeNode[]> {
    const roots = await this.prisma.page.findMany({
      where: { parentId: null, archivedAt: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    const counts = await this.childCounts(roots.map((page) => page.id));
    return roots.map((page) => ({
      ...toPageSummary(page),
      hasChildren: (counts.get(page.id) ?? 0) > 0,
    }));
  }

  /**
   * Ordered child pages, derived from the parent's `child_page` blocks
   * (§3.1: nested ordering comes from block position). Archived excluded.
   */
  async getChildren(id: string): Promise<PageTreeNode[]> {
    const parent = await this.prisma.page.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!parent) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    const blocks = await this.prisma.block.findMany({
      where: {
        pageId: id,
        type: BlockType.CHILD_PAGE,
        childPageId: { not: null },
      },
      orderBy: { order: 'asc' },
      select: { childPageId: true },
    });
    const childIds = blocks.map((block) => block.childPageId as string);
    if (childIds.length === 0) return [];
    const pages = await this.prisma.page.findMany({
      where: { id: { in: childIds }, archivedAt: null },
    });
    const byId = new Map(pages.map((page) => [page.id, page]));
    const ordered = childIds.flatMap((childId) => {
      const page = byId.get(childId);
      return page ? [page] : [];
    });
    const counts = await this.childCounts(ordered.map((page) => page.id));
    return ordered.map((page) => ({
      ...toPageSummary(page),
      hasChildren: (counts.get(page.id) ?? 0) > 0,
    }));
  }

  /** Page metadata (archived included — the UI decides fallback) + ancestors. */
  async getDetail(id: string): Promise<{
    page: PageSummary;
    breadcrumb: PageSummary[];
  }> {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    const breadcrumb: PageSummary[] = [];
    const seen = new Set<string>([page.id]);
    let parentId = page.parentId;
    let depth = 0;
    while (parentId !== null && depth < 50) {
      const parent: Page | null = await this.prisma.page.findUnique({
        where: { id: parentId },
      });
      if (!parent || seen.has(parent.id)) break;
      seen.add(parent.id);
      breadcrumb.unshift(toPageSummary(parent));
      parentId = parent.parentId;
      depth += 1;
    }
    return { page: toPageSummary(page), breadcrumb };
  }

  /**
   * Create a page. With `parentId`, the page row AND its `child_page`
   * block are written in one transaction (§3.1 lifecycle).
   */
  async createPageDto(input: unknown): Promise<PageSummary> {
    const dto: CreatePageDto = parseOrThrow(CreatePageSchema, input);
    const icon = this.resolveIconOrThrow(dto, null);
    if (dto.parentId) {
      const parent = await this.prisma.page.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(`Parent page ${dto.parentId} not found`);
      }
      if (parent.archivedAt !== null) {
        throw new BadRequestException('Parent page is archived');
      }
      return this.prisma.$transaction(async (tx) => {
        const page = await tx.page.create({
          data: {
            title: dto.title,
            parent: { connect: { id: dto.parentId as string } },
            iconType: icon?.type ?? null,
            iconValue: icon?.value ?? null,
            // Nested ordering derives from the child_page block; no
            // sibling position for nested pages (§3.1).
            position: null,
          },
        });
        const order = await this.childBlockOrder(
          tx,
          dto.parentId as string,
          dto.afterBlockId,
        );
        await tx.block.create({
          data: {
            page: { connect: { id: dto.parentId as string } },
            type: BlockType.CHILD_PAGE,
            content: {
              type: 'custom-child-page',
              version: 1,
              childPageId: page.id,
            },
            order,
            childPage: { connect: { id: page.id } },
            searchableText: '',
          },
        });
        return toPageSummary(page);
      });
    }
    const position = dto.position ?? (await this.nextRootPosition());
    const page = await this.prisma.page.create({
      data: {
        title: dto.title,
        iconType: icon?.type ?? null,
        iconValue: icon?.value ?? null,
        position,
      },
    });
    return toPageSummary(page);
  }

  /** Rename / icon. Icon fields follow resolvePageIcon pair semantics. */
  async updatePageDto(id: string, input: unknown): Promise<PageSummary> {
    const dto = parseOrThrow(UpdatePageSchema, input);
    const existing = await this.prisma.page.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    const icon = this.resolveIconOrThrow(dto, toPageSummary(existing).icon);
    const data: Prisma.PageUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.iconType !== undefined || dto.iconValue !== undefined) {
      data.iconType = icon?.type ?? null;
      data.iconValue = icon?.value ?? null;
    }
    const updated = await this.prisma.page.update({ where: { id }, data });
    return toPageSummary(updated);
  }

  /** Archive a page and its descendants (soft delete). Idempotent. */
  async archivePage(id: string): Promise<PageSummary> {
    const existing = await this.prisma.page.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    const ids = await this.collectSubtreeIds(id);
    await this.prisma.page.updateMany({
      where: { id: { in: ids } },
      data: { archivedAt: new Date() },
    });
    const updated = await this.prisma.page.findUniqueOrThrow({
      where: { id },
    });
    return toPageSummary(updated);
  }

  /** Unarchive a page and its descendants. Idempotent. */
  async restorePage(id: string): Promise<PageSummary> {
    const existing = await this.prisma.page.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Page ${id} not found`);
    }
    const ids = await this.collectSubtreeIds(id);
    await this.prisma.page.updateMany({
      where: { id: { in: ids } },
      data: { archivedAt: null },
    });
    const updated = await this.prisma.page.findUniqueOrThrow({
      where: { id },
    });
    return toPageSummary(updated);
  }

  private resolveIconOrThrow(dto: IconInput, current: PageIcon): PageIcon {
    const result = resolvePageIcon(dto, current);
    if (result !== null && 'error' in result) {
      throw new BadRequestException(result.error);
    }
    return result;
  }

  private async nextRootPosition(): Promise<string> {
    const last = await this.prisma.page.findFirst({
      where: { parentId: null, archivedAt: null, position: { not: null } },
      orderBy: { position: 'desc' },
    });
    try {
      return generateKeyBetween(last?.position ?? null, null);
    } catch {
      // Legacy P1.1 backfill keys (`00000001`-style) are not fractional-index
      // keys and make generateKeyBetween throw (500 on create). Start a
      // fresh chain instead: ASCII digits sort before letters, so the new
      // page lands after all legacy rows, and later creates chain off it.
      return generateKeyBetween(null, null);
    }
  }

  private async childBlockOrder(
    tx: Prisma.TransactionClient,
    parentId: string,
    afterBlockId?: string | null,
  ): Promise<string> {
    if (!afterBlockId) {
      const last = await tx.block.findFirst({
        where: { pageId: parentId },
        orderBy: { order: 'desc' },
      });
      return generateKeyBetween(last?.order ?? null, null);
    }
    const blocks = await tx.block.findMany({
      where: { pageId: parentId },
      orderBy: { order: 'asc' },
      select: { id: true, order: true },
    });
    const index = blocks.findIndex((block) => block.id === afterBlockId);
    if (index === -1) {
      throw new BadRequestException(
        `afterBlockId ${afterBlockId} not found in parent page`,
      );
    }
    return generateKeyBetween(
      blocks[index].order,
      blocks[index + 1]?.order ?? null,
    );
  }

  private async childCounts(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.page.groupBy({
      by: ['parentId'],
      where: { parentId: { in: ids }, archivedAt: null },
      _count: { _all: true },
    });
    const counts = new Map<string, number>();
    for (const row of rows) {
      if (row.parentId !== null) counts.set(row.parentId, row._count._all);
    }
    return counts;
  }

  private async collectSubtreeIds(rootId: string): Promise<string[]> {
    const ids = [rootId];
    const queue = [rootId];
    const seen = new Set([rootId]);
    while (queue.length > 0) {
      const parentId = queue.shift() as string;
      const children: PageWithId[] = await this.prisma.page.findMany({
        where: { parentId },
        select: { id: true },
      });
      for (const child of children) {
        if (!seen.has(child.id)) {
          seen.add(child.id);
          ids.push(child.id);
          queue.push(child.id);
        }
      }
    }
    return ids;
  }
}
