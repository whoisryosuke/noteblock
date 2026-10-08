import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Block, BlockType, Prisma } from 'shared';
import { BLOCK_TYPE_TO_KIND } from 'shared/blocks';
import { extractPlainText } from 'shared/text';
import { PrismaService } from 'src/prisma/prisma.service';
import { PagesService } from 'src/page/page.service';

const REGISTRY_TYPES = Object.keys(BLOCK_TYPE_TO_KIND);

/** Reject anything outside the shared block registry (P1.4). */
function validatedType(input: unknown): BlockType {
  if (
    typeof input !== 'string' ||
    (BLOCK_TYPE_TO_KIND as Partial<Record<string, string>>)[input] === undefined
  ) {
    throw new BadRequestException(
      `Unknown block type ${JSON.stringify(input) ?? 'missing'} — expected one of: ${REGISTRY_TYPES.join(', ')}`,
    );
  }
  return input as BlockType;
}

function assertBlockContent(
  content: unknown,
): asserts content is Record<string, unknown> {
  if (
    typeof content !== 'object' ||
    content === null ||
    Array.isArray(content)
  ) {
    throw new BadRequestException('Block content must be an object');
  }
}

/**
 * Resolve the child-page link for a write.
 * - `CHILD_PAGE` keeps the stored link when the writer omits the field
 *   (same-type upserts, e.g. reorder), but converting TO `child_page`
 *   requires an explicit target.
 * - Other types never carry a link (explicit values are rejected).
 */
function resolveChildPageIdForWrite(
  type: BlockType,
  input: unknown,
  existing: { type: BlockType; childPageId: string | null } | null,
): string | null {
  if (type === BlockType.CHILD_PAGE) {
    if (input === undefined) {
      if (
        existing?.type === BlockType.CHILD_PAGE &&
        existing.childPageId !== null
      ) {
        return existing.childPageId;
      }
      throw new BadRequestException('child_page blocks require childPageId');
    }
    if (typeof input !== 'string' || input.length === 0) {
      throw new BadRequestException('child_page blocks require childPageId');
    }
    return input;
  }
  if (input !== undefined && input !== null) {
    throw new BadRequestException(
      `childPageId is only allowed for ${BlockType.CHILD_PAGE} blocks`,
    );
  }
  return null;
}

function isMissingRow(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2025'
  );
}

@Injectable()
export class BlockService {
  constructor(
    private prisma: PrismaService,
    private pagesService: PagesService,
  ) {}

  async block(
    blockWhereUniqueInput: Prisma.BlockWhereUniqueInput,
  ): Promise<Block | null> {
    return this.prisma.block.findUnique({
      where: blockWhereUniqueInput,
    });
  }

  async blocks(params: {
    skip?: number;
    take?: number;
    cursor?: Prisma.BlockWhereUniqueInput;
    where?: Prisma.BlockWhereInput;
    orderBy?: Prisma.BlockOrderByWithRelationInput;
  }): Promise<Block[]> {
    const { skip, take, cursor, where, orderBy } = params;
    return this.prisma.block.findMany({
      skip,
      take,
      cursor,
      where,
      orderBy,
    });
  }

  async createBlock(data: Prisma.BlockUncheckedCreateInput): Promise<Block> {
    const type = validatedType(data.type);
    assertBlockContent(data.content);
    const childPageId = resolveChildPageIdForWrite(
      type,
      data.childPageId,
      null,
    );
    await this.assertChildTarget(type, childPageId);
    const created = await this.prisma.block.create({
      data: {
        ...data,
        type,
        childPageId,
        searchableText: extractPlainText(data.content),
      },
    });
    await this.maybeRestore(type, childPageId);
    return created;
  }

  async updateBlock(params: {
    where: Prisma.BlockWhereUniqueInput;
    data: Prisma.BlockUncheckedUpdateInput;
  }): Promise<Block> {
    const { where, data } = params;
    const existing = await this.prisma.block.findUnique({ where });
    if (!existing) {
      throw new NotFoundException('Block not found');
    }
    const type =
      data.type === undefined ? existing.type : validatedType(data.type);
    if (data.content !== undefined) assertBlockContent(data.content);
    const childPageId = resolveChildPageIdForWrite(
      type,
      data.childPageId,
      existing,
    );
    await this.assertChildTarget(type, childPageId);
    await this.maybeArchiveOnUnlink(existing, type, childPageId);
    try {
      const updated = await this.prisma.block.update({
        where,
        data: {
          ...data,
          type,
          childPageId,
          ...(data.content !== undefined
            ? { searchableText: extractPlainText(data.content) }
            : {}),
        },
      });
      await this.maybeRestore(type, childPageId);
      return updated;
    } catch (error) {
      if (isMissingRow(error)) {
        throw new NotFoundException('Block not found');
      }
      throw error;
    }
  }

  async deleteBlock(where: Prisma.BlockWhereUniqueInput): Promise<Block> {
    const existing = await this.prisma.block.findUnique({ where });
    if (!existing) {
      throw new NotFoundException('Block not found');
    }
    // Removing a child_page block archives the target subtree (§3.1).
    // The row itself is deleted so hydration won't resurrect it.
    if (
      existing.type === BlockType.CHILD_PAGE &&
      existing.childPageId !== null
    ) {
      await this.pagesService.archivePage(existing.childPageId);
    }
    try {
      return await this.prisma.block.delete({ where });
    } catch (error) {
      if (isMissingRow(error)) {
        throw new NotFoundException('Block not found');
      }
      throw error;
    }
  }

  async upsertBlock(
    data: Prisma.BlockUncheckedCreateInput & { id: string },
  ): Promise<Block> {
    const type = validatedType(data.type);
    assertBlockContent(data.content);
    const existing = await this.prisma.block.findUnique({
      where: { id: data.id },
    });
    const childPageId = resolveChildPageIdForWrite(
      type,
      data.childPageId,
      existing,
    );
    await this.assertChildTarget(type, childPageId);
    await this.maybeArchiveOnUnlink(existing, type, childPageId);
    const { id, ...rest } = data;
    const upserted = await this.prisma.block.upsert({
      where: { id },
      create: {
        id,
        ...rest,
        type,
        childPageId,
        searchableText: extractPlainText(data.content),
      },
      update: {
        ...rest,
        type,
        childPageId,
        searchableText: extractPlainText(data.content),
      },
    });
    // Re-adding a child_page block unarchives its target (§3.1, undo path).
    await this.maybeRestore(type, childPageId);
    return upserted;
  }

  async blocksByPage(pageId: string): Promise<Block[]> {
    return this.prisma.block.findMany({
      where: { pageId },
      orderBy: { order: 'asc' },
    });
  }

  /** 404 when a CHILD_PAGE write references a missing page. */
  private async assertChildTarget(
    type: BlockType,
    childPageId: string | null,
  ): Promise<void> {
    if (type !== BlockType.CHILD_PAGE || childPageId === null) return;
    const target = await this.prisma.page.findUnique({
      where: { id: childPageId },
      select: { id: true },
    });
    if (!target) {
      throw new NotFoundException(`Child page ${childPageId} not found`);
    }
  }

  /**
   * When a block stops linking a page (deleted link, type change, or
   * retarget), the previously linked subtree is archived.
   */
  private async maybeArchiveOnUnlink(
    existing: Block | null,
    nextType: BlockType,
    nextChildPageId: string | null,
  ): Promise<void> {
    if (
      existing?.type === BlockType.CHILD_PAGE &&
      existing.childPageId !== null &&
      (nextType !== BlockType.CHILD_PAGE ||
        nextChildPageId !== existing.childPageId)
    ) {
      await this.pagesService.archivePage(existing.childPageId);
    }
  }

  private async maybeRestore(
    type: BlockType,
    childPageId: string | null,
  ): Promise<void> {
    if (type !== BlockType.CHILD_PAGE || childPageId === null) return;
    const target = await this.prisma.page.findUnique({
      where: { id: childPageId },
      select: { archivedAt: true },
    });
    if (target?.archivedAt !== null && target?.archivedAt !== undefined) {
      await this.pagesService.restorePage(childPageId);
    }
  }
}
