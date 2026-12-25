import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';
import { FaultsModule } from '../faults/faults.module';
import { SymptomsModule } from '../symptoms/symptoms.module';
import { AdminAuthController } from './admin-auth.controller';
import { AdminCategoriesController } from './admin-categories.controller';
import { AdminFaultsController } from './admin-faults.controller';
import { AdminSymptomsController, AdminWeightsController } from './admin-symptoms.controller';

@Module({
  imports: [AuthModule, CategoriesModule, FaultsModule, SymptomsModule],
  controllers: [
    AdminAuthController,
    AdminFaultsController,
    AdminCategoriesController,
    AdminSymptomsController,
    AdminWeightsController,
  ],
})
export class AdminModule {}
