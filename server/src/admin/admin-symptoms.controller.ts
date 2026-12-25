import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSymptomDto, UpdateSymptomDto } from '../symptoms/dto/symptom.dto';
import { SymptomsService } from '../symptoms/symptoms.service';

@UseGuards(JwtAuthGuard)
@Controller('admin/symptoms')
export class AdminSymptomsController {
  constructor(private readonly symptoms: SymptomsService) {}

  @Get()
  list() {
    return this.symptoms.findAll();
  }

  @Post()
  create(@Body() dto: CreateSymptomDto) {
    return this.symptoms.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSymptomDto) {
    return this.symptoms.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.symptoms.remove(id);
  }
}

/** 权重配置：PUT /api/admin/faults/:faultId/weights  body: { items:[{symptomId, weight}] } */
@UseGuards(JwtAuthGuard)
@Controller('admin/faults')
export class AdminWeightsController {
  constructor(private readonly symptoms: SymptomsService) {}

  @Put(':faultId/weights')
  setWeights(
    @Param('faultId', ParseIntPipe) faultId: number,
    @Body('items') items: { symptomId: number; weight: number }[],
  ) {
    return this.symptoms.setFaultWeights(faultId, items ?? []);
  }
}
