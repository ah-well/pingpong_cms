import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { FaultsService } from './faults.service';
import { SelfCheckDto } from './dto/fault.dto';

/** 公开侧：错误动作列表 https://…/api/faults */
@Controller('faults')
export class FaultsController {
  constructor(private readonly faults: FaultsService) {}

  @Get()
  list(
    @Query('categoryId') categoryId?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('tech') tech?: string,
  ) {
    return this.faults.findAll({
      categoryId: categoryId ? Number(categoryId) : undefined,
      categorySlug,
      tech,
    });
  }

  @Get(':idOrSlug')
  detail(@Param('idOrSlug') idOrSlug: string) {
    return this.faults.findOne(idOrSlug);
  }
}

/** 公开侧：多字段搜索 GET /api/search?q=翻腕 */
@Controller('search')
export class SearchController {
  constructor(private readonly faults: FaultsService) {}

  @Get()
  search(@Query('q') q = '', @Query('limit') limit?: string) {
    return this.faults.search(q, limit ? Number(limit) : 20);
  }
}

/** 公开侧：快速自查 POST /api/self-check  body: { symptomIds:[1,2,3] } */
@Controller('self-check')
export class SelfCheckController {
  constructor(private readonly faults: FaultsService) {}

  @Post()
  check(@Body() dto: SelfCheckDto) {
    return this.faults.selfCheck(dto.symptomIds);
  }
}
