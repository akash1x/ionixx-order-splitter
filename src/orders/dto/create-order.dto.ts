import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderType } from '../interfaces/order.interface';

export class StockAllocationDto {
  @ApiProperty({
    description: 'Stock ticker symbol',
    example: 'AAPL',
  })
  @IsString()
  @IsNotEmpty()
  symbol: string;

  @ApiProperty({
    description: 'Percentage allocation in the portfolio (0-100)',
    example: 60,
  })
  @IsNumber()
  @Min(0.01, { message: 'Percentage must be greater than 0' })
  percentage: number;

  @ApiPropertyOptional({
    description:
      'Optional market price override. Defaults to configured price ($100)',
    example: 150.5,
  })
  @IsOptional()
  @IsNumber()
  @Min(0.01, { message: 'Price must be greater than 0' })
  price?: number;
}

export class CreateOrderDto {
  @ApiProperty({
    description: 'Order type: BUY or SELL',
    enum: OrderType,
    example: OrderType.BUY,
  })
  @IsEnum(OrderType, { message: 'Type must be either BUY or SELL' })
  type: OrderType;

  @ApiProperty({
    description: 'Total USD amount to invest or sell',
    example: 100,
  })
  @IsNumber()
  @Min(0.01, { message: 'Total amount must be greater than 0' })
  totalAmount: number;

  @ApiProperty({
    description:
      'List of stock allocations in the model portfolio. Percentages must sum to 100.',
    type: [StockAllocationDto],
    example: [
      { symbol: 'AAPL', percentage: 60 },
      { symbol: 'TSLA', percentage: 40 },
    ],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Portfolio must contain at least 1 stock' })
  @ValidateNested({ each: true })
  @Type(() => StockAllocationDto)
  portfolio: StockAllocationDto[];
}
