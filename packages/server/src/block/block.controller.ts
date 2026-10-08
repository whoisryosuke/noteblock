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
  NotFoundException,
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
    const block = await this.blocksService.block({ id });
    if (!block) {
      throw new NotFoundException(`Block ${id} not found`);
    }
    return block;
  }

  @Post()
  async create(@Body() createBlockDto: Prisma.BlockUncheckedCreateInput) {
    return this.blocksService.createBlock(createBlockDto);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateBlockDto: Prisma.BlockUncheckedUpdateInput,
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
  @HttpCode(200)
  async upsert(
    @Body()
    createBlockDto: Prisma.BlockUncheckedCreateInput & { id: string },
  ) {
    return this.blocksService.upsertBlock(createBlockDto);
  }
}
