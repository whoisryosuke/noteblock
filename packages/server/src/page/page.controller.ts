import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { PagesService } from './page.service';
import { Prisma } from 'src/generated/prisma/client';

@Controller('pages') // This sets the base route to /pages
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Get()
  async findAll(@Query() query: any) {
    // Passes query parameters (skip, take, etc.) directly to the service
    return this.pagesService.pages(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    // Wraps the ID into the format Prisma expects for unique lookups
    return this.pagesService.page({ id });
  }

  @Post()
  async create(@Body() createPageDto: Prisma.PageCreateInput) {
    return this.pagesService.createPage(createPageDto);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updatePageDto: Prisma.PageUpdateInput,
  ) {
    return this.pagesService.updatePage({
      where: { id },
      data: updatePageDto,
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.pagesService.deletePage({ id });
  }
}
