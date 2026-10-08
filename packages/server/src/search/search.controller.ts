import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';

@Controller('search') // This sets the base route to /search
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async search(@Query('q') q?: string) {
    return this.searchService.search(q ?? '');
  }
}
