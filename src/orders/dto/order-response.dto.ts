import { ApiProperty } from '@nestjs/swagger';
import { OrderType } from '../interfaces/order.interface';

export class StockOrderResponseDto {
  @ApiProperty({ description: 'Stock ticker symbol', example: 'AAPL' })
  symbol: string;

  @ApiProperty({
    description: 'Dollar amount allocated to this stock',
    example: 60,
  })
  amount: number;

  @ApiProperty({
    description: 'Number of shares to purchase/sell',
    example: 0.6,
  })
  quantity: number;

  @ApiProperty({
    description: 'Price per share used for calculation',
    example: 100,
  })
  price: number;
}

export class OrderResponseDto {
  @ApiProperty({
    description: 'Unique order identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'Order type',
    enum: OrderType,
    example: OrderType.BUY,
  })
  type: OrderType;

  @ApiProperty({ description: 'Total USD amount', example: 100 })
  totalAmount: number;

  @ApiProperty({
    description: 'Date when orders should be executed (next market-open day)',
    example: '2026-02-16',
  })
  executionDate: string;

  @ApiProperty({
    description: 'Per-stock order breakdown',
    type: [StockOrderResponseDto],
  })
  orders: StockOrderResponseDto[];

  @ApiProperty({
    description: 'Timestamp when the order was created',
    example: '2026-02-15T12:00:00.000Z',
  })
  createdAt: string;
}
