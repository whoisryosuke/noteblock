import { Test, TestingModule } from '@nestjs/testing';
import { PagesService } from './page.service';
import { PrismaService } from 'src/prisma/prisma.service';

describe('PageService', () => {
  let service: PagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PagesService, { provide: PrismaService, useValue: {} }],
    }).compile();

    service = module.get<PagesService>(PagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createPageDto with parentId', () => {
    it('creates the page and its child_page block in one transaction', async () => {
      const parentId = '12345678-1234-4234-8234-123456789012';
      const parent = {
        id: parentId,
        title: 'Parent',
        archivedAt: null,
      };
      const child = {
        id: 'child-1',
        title: 'Child',
        parentId,
        position: null,
        iconType: null,
        iconValue: null,
        archivedAt: null,
        updatedAt: new Date(),
      };
      type PageData = { title: string };
      type BlockData = {
        type: string;
        childPage: { connect: { id: string } };
        content: { childPageId: string };
      };
      let createdPageData: PageData | undefined;
      let createdBlockData: BlockData | undefined;
      const tx = {
        page: {
          create: jest.fn((args: { data: PageData }) => {
            createdPageData = args.data;
            return Promise.resolve(child);
          }),
        },
        block: {
          create: jest.fn((args: { data: BlockData }) => {
            createdBlockData = args.data;
            return Promise.resolve({});
          }),
          findFirst: jest.fn().mockResolvedValue(null),
          findMany: jest.fn().mockResolvedValue([]),
        },
      };
      const prisma = {
        page: { findUnique: jest.fn().mockResolvedValue(parent) },
        $transaction: jest.fn((cb: (tx: unknown) => unknown) => cb(tx)),
      };
      const module: TestingModule = await Test.createTestingModule({
        providers: [PagesService, { provide: PrismaService, useValue: prisma }],
      }).compile();
      const pages = module.get<PagesService>(PagesService);

      const result = await pages.createPageDto({
        title: 'Child',
        parentId,
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(createdPageData).toMatchObject({ title: 'Child' });
      expect(createdBlockData).toMatchObject({
        type: 'CHILD_PAGE',
        childPage: { connect: { id: 'child-1' } },
      });
      expect(createdBlockData?.content.childPageId).toBe('child-1');
      expect(result.id).toBe('child-1');
    });
  });
});
