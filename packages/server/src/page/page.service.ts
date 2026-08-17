import { Injectable } from '@nestjs/common';
import { Page, Prisma } from 'src/generated/prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PagesService {
  constructor(private prisma: PrismaService) {}

  async page(
    pageWhereUniqueInput: Prisma.PageWhereUniqueInput,
  ): Promise<Page | null> {
    return this.prisma.page.findUnique({
      where: pageWhereUniqueInput,
    });
  }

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

  async createPage(data: Prisma.PageCreateInput): Promise<Page> {
    return this.prisma.page.create({
      data,
    });
  }

  async updatePage(params: {
    where: Prisma.PageWhereUniqueInput;
    data: Prisma.PageUpdateInput;
  }): Promise<Page> {
    const { where, data } = params;
    return this.prisma.page.update({
      data,
      where,
    });
  }

  async deletePage(where: Prisma.PageWhereUniqueInput): Promise<Page> {
    return this.prisma.page.delete({
      where,
    });
  }
}
