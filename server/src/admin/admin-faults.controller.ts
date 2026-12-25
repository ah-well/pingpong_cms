import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFaultDto, ReorderDto, UpdateFaultDto } from '../faults/dto/fault.dto';
import { FaultsService } from '../faults/faults.service';

@UseGuards(JwtAuthGuard)
@Controller('admin/faults')
export class AdminFaultsController {
  constructor(private readonly faults: FaultsService) {}

  @Get()
  list(@Query('status') status?: string, @Query('categoryId') categoryId?: string) {
    return this.faults.findAll({
      includeUnpublished: true,
      status,
      categoryId: categoryId ? Number(categoryId) : undefined,
    });
  }

  /** 排序必须在 :id 之前声明，避免被通配路由吃掉 */
  @Patch('reorder')
  reorder(@Body() dto: ReorderDto) {
    return this.faults.reorder(dto.items);
  }

  @Get(':id')
  detail(@Param('id', ParseIntPipe) id: number) {
    return this.faults.findOne(String(id));
  }

  @Post()
  create(@Body() dto: CreateFaultDto) {
    return this.faults.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateFaultDto) {
    return this.faults.update(id, dto);
  }

  @Patch(':id/status')
  toggleStatus(@Param('id', ParseIntPipe) id: number, @Body('status') status: string) {
    return this.faults.update(id, { status } as UpdateFaultDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.faults.remove(id);
  }
}
