import { IsString, IsNotEmpty, IsArray, IsNumber, IsOptional } from 'class-validator';

export class PickItemDto {
  @IsString()
  @IsNotEmpty()
  itemId: string;

  @IsNumber()
  qty: number;

  @IsString()
  @IsOptional()
  lotNumber?: string;
}

export class ConfirmPickListDto {
  @IsString()
  @IsOptional()
  orderId?: string;

  @IsArray()
  @IsOptional()
  pickedItems?: PickItemDto[];

  @IsString()
  @IsOptional()
  notes?: string;
}
