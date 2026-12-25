import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { SymptomsModule } from './symptoms/symptoms.module';
import { FaultsModule } from './faults/faults.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [PrismaModule, AuthModule, CategoriesModule, SymptomsModule, FaultsModule, AdminModule],
})
export class AppModule {}
