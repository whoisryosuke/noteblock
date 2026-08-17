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
import { FolderService } from './folder.service';
import { Prisma } from 'src/generated/prisma/client';

@Controller('folders') // This sets the base route to /folders
export class FolderController {
  constructor(private readonly foldersService: FolderService) {}

  @Get()
  async findAll(@Query() query: any) {
    // Passes query parameters (skip, take, etc.) directly to the service
    return this.foldersService.folders(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    // Wraps the ID into the format Prisma expects for unique lookups
    return this.foldersService.folder({ id });
  }

  @Post()
  async create(@Body() createFolderDto: Prisma.FolderCreateInput) {
    return this.foldersService.createFolder(createFolderDto);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateFolderDto: Prisma.FolderUpdateInput,
  ) {
    return this.foldersService.updateFolder({
      where: { id },
      data: updateFolderDto,
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.foldersService.deleteFolder({ id });
  }
}
