import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsNumber,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '@prisma/client';

export class CreateOrderItemDto {
  @IsOptional()
  @IsString()
  itemId?: string;

  @IsString()
  @IsNotEmpty()
  productName: string;

  @IsNumber()
  @Min(0.001)
  @Type(() => Number)
  orderQty: number;

  @IsString()
  @IsNotEmpty()
  uom: string; // Tấm, Cây, Cuộn, Bộ

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  unitPrice: number;

  @IsOptional()
  technicalSpecs?: any;
}

export class CreateOrderDto {
  @IsString()
  @IsNotEmpty()
  customerId: string;

  @IsString()
  @IsNotEmpty()
  deliveryAddress: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  deliveryLat?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  deliveryLng?: number;

  @IsOptional()
  @IsString()
  slaDeliveryDate?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  depositRequired?: number = 0;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  depositPaid?: number = 0;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  @IsOptional()
  breakdownData?: any;

  @IsOptional()
  customFields?: any;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  @IsNotEmpty()
  status: OrderStatus;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class QueryOrderDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;
}

export class MergeOrdersDto {
  @IsArray()
  @IsString({ each: true })
  orderIds: string[];

  @IsOptional()
  @IsString()
  notes?: string;
}

export class SplitItemDto {
  @IsString()
  orderItemId: string;

  @IsNumber()
  @Min(0.001)
  @Type(() => Number)
  splitQty: number;
}

export class SplitOrderDto {
  @IsString()
  originalOrderId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SplitItemDto)
  itemsToSplit: SplitItemDto[];

  @IsOptional()
  @IsString()
  newDeliveryAddress?: string;

  @IsOptional()
  @IsString()
  newSlaDeliveryDate?: string;
}

