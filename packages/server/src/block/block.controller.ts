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
import { BlockService } from './block.service';
import type { Prisma } from 'shared';

@Controller('blocks') // This sets the base route to /blocks
export class BlockController {
  constructor(private readonly blocksService: BlockService) {}

  @Get()
  async findAll(@Query() query: any) {
    // Passes query parameters (skip, take, etc.) directly to the service
    return this.blocksService.blocks(query);
  }

  @Get('page/:pageId')
  async findByPage(@Param('pageId') pageId: string) {
    return this.blocksService.blocksByPage(pageId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    // Wraps the ID into the format Prisma expects for unique lookups
    return this.blocksService.block({ id });
  }

  @Post()
  async create(@Body() createBlockDto: Prisma.BlockCreateInput) {
    return this.blocksService.createBlock(createBlockDto);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateBlockDto: Prisma.BlockUpdateInput,
  ) {
    return this.blocksService.updateBlock({
      where: { id },
      data: updateBlockDto,
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.blocksService.deleteBlock({ id });
  }

  @Post('upsert')
  async upsert(
    @Body() createBlockDto: Prisma.BlockCreateInput & { id: string },
  ) {
    return this.blocksService.upsertBlock(createBlockDto);
  }
}
