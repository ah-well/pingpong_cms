import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class PracticeItemDto {
  @IsIn(['BARE', 'BALL'], { message: '练习类型只能是 BARE（徒手）或 BALL（有球）' })
  type!: string;

  @IsString()
  @IsNotEmpty({ message: '练习内容不能为空' })
  @MaxLength(500)
  content!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  setsReps?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateFaultDto {
  @IsString()
  @IsNotEmpty({ message: '错误名称不能为空' })
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  summary?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  symptoms?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  causes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  harms?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyPoints?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  practiceNotes?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PracticeItemDto)
  practices?: PracticeItemDto[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  categoryIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  relatedFaultIds?: number[];

  @IsOptional()
  @IsIn(['PUBLISHED', 'DRAFT'], { message: 'status 只能是 PUBLISHED 或 DRAFT' })
  status?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateFaultDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  summary?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  symptoms?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  causes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  harms?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyPoints?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  practiceNotes?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PracticeItemDto)
  practices?: PracticeItemDto[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  categoryIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  relatedFaultIds?: number[];

  @IsOptional()
  @IsIn(['PUBLISHED', 'DRAFT'])
  status?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

/** 批量排序：PATCH /api/admin/faults/reorder  body: { items:[{id, sortOrder}] } */
export class ReorderDto {
  @IsArray()
  @ArrayNotEmpty()
  items!: { id: number; sortOrder: number }[];
}

/** 快速自查：POST /api/self-check  body: { symptomIds:[1,2,3] } */
export class SelfCheckDto {
  @IsArray()
  @ArrayNotEmpty({ message: '请至少选择一个症状' })
  @IsInt({ each: true })
  symptomIds!: number[];
}
