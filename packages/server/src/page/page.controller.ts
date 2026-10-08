import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
} from '@nestjs/common';
import { PagesService } from './page.service';

@Controller('pages') // This sets the base route to /pages
export class PageController {
  constructor(private readonly pagesService: PagesService) {}

  // NOTE: 'tree' must stay before ':id' or Express matches it as an id
  // (same lesson as BlockController 'page/:pageId' before ':id').
  @Get('tree')
  async getTree() {
    return this.pagesService.getTree();
  }

  @Get()
  async findAll(@Query() query: any) {
    // Legacy list used by the current sidebar; prefer GET /pages/tree.
    return this.pagesService.pages(query);
  }

  @Get(':id/children')
  async getChildren(@Param('id') id: string) {
    return this.pagesService.getChildren(id);
  }

  @Get(':id')
  async getDetail(@Param('id') id: string) {
    return this.pagesService.getDetail(id);
  }

  @Post()
  async create(@Body() body: unknown) {
    return this.pagesService.createPageDto(body);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: unknown) {
    return this.pagesService.updatePageDto(id, body);
  }

  @Delete(':id')
  async archive(@Param('id') id: string) {
    // Soft delete: archives the page and its descendants (P1.3).
    return this.pagesService.archivePage(id);
  }

  @Post(':id/restore')
  @HttpCode(200)
  async restore(@Param('id') id: string) {
    return this.pagesService.restorePage(id);
  }
}
