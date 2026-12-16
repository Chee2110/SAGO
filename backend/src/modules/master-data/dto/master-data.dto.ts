import { IsString, IsNotEmpty, IsOptional, IsEnum, IsNumber, Min } from 'class-validator';
import { ItemCategory } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateMasterItemDto {
  @IsString()
  @IsNotEmpty()
  sku: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(ItemCategory)
  @IsOptional()
  category?: ItemCategory;

  @IsString()
  @IsNotEmpty()
  primaryUom: string; // Tấm, Cây, Cuộn, Bộ

  @IsString()
  @IsOptional()
  secondaryUom?: string = 'kg';

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  conversionRatio?: number = 1.0;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  standardLength?: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  standardWidth?: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  thickness?: number;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  density?: number = 7.85;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  unitPrice?: number = 0;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  minStockAlert?: number = 0;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  maxStockLevel?: number = 1000;
}

export class QueryMasterItemDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(ItemCategory)
  category?: ItemCategory;

  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  lowStock?: string;
}
