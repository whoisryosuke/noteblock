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
});
