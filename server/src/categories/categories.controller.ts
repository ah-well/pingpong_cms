import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { CategoriesService } from './categories.service';

/** 公开侧：GET /api/categories?type=TECH */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@Query('type') type?: string) {
    return this.categories.findAll(type);
  }

  @Get(':id')
  detail(@Param('id', ParseIntPipe) id: number) {
    return this.categories.findOne(id);
  }
}
