import { Controller, Get } from '@nestjs/common';
import { SymptomsService } from './symptoms.service';

/** 公开侧：GET /api/symptoms */
@Controller('symptoms')
export class SymptomsController {
  constructor(private readonly symptoms: SymptomsService) {}

  @Get()
  list() {
    return this.symptoms.findAll();
  }
}
