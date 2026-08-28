import { Injectable } from '@nestjs/common';
import { Block, Prisma } from 'shared';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class BlockService {
  constructor(private prisma: PrismaService) {}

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

  async createBlock(data: Prisma.BlockCreateInput): Promise<Block> {
    return this.prisma.block.create({
      data,
    });
  }

  async updateBlock(params: {
    where: Prisma.BlockWhereUniqueInput;
    data: Prisma.BlockUpdateInput;
  }): Promise<Block> {
    const { where, data } = params;
    return this.prisma.block.update({
      data,
      where,
    });
  }

  async deleteBlock(where: Prisma.BlockWhereUniqueInput): Promise<Block> {
    return this.prisma.block.delete({
      where,
    });
  }

  async upsertBlock(
    data: Prisma.BlockCreateInput & { id: string },
  ): Promise<Block> {
    const { id, ...rest } = data;
    return this.prisma.block.upsert({
      where: { id },
      create: { id, ...rest },
      update: rest,
    });
  }

  async blocksByPage(pageId: string): Promise<Block[]> {
    return this.prisma.block.findMany({
      where: { pageId },
      orderBy: { order: 'asc' },
    });
  }
}
