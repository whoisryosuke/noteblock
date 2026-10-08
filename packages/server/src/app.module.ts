import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma/prisma.service';
import { PagesService } from './page/page.service';
import { BlockService } from './block/block.service';
import { PageController } from './page/page.controller';
import { BlockController } from './block/block.controller';
import { FolderController } from './folder/folder.controller';
import { FolderService } from './folder/folder.service';
import { SearchController } from './search/search.controller';
import { SearchService } from './search/search.service';

@Module({
  imports: [ConfigModule.forRoot()],
  controllers: [
    AppController,
    PageController,
    BlockController,
    FolderController,
    SearchController,
  ],
  providers: [
    AppService,
    PrismaService,
    PagesService,
    BlockService,
    FolderService,
    SearchService,
  ],
})
export class AppModule {}
