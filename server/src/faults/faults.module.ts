import { Module } from '@nestjs/common';
import { FaultsController, SearchController, SelfCheckController } from './faults.controller';
import { FaultsService } from './faults.service';

@Module({
  controllers: [FaultsController, SearchController, SelfCheckController],
  providers: [FaultsService],
  exports: [FaultsService],
})
export class FaultsModule {}
