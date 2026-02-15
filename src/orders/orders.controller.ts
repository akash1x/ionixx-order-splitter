import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderResponseDto } from './dto/order-response.dto';
import { OrderType } from './interfaces/order.interface';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Split an order across a model portfolio',
    description:
      'Accepts a model portfolio with stock allocations and a total amount, then returns the per-stock breakdown including amounts, quantities, and execution date.',
  })
  @ApiResponse({
    status: 201,
    description: 'Order successfully split and created',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input (e.g., allocations do not sum to 100%)',
  })
  createOrder(@Body() createOrderDto: CreateOrderDto): OrderResponseDto {
    return this.ordersService.splitOrder(createOrderDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all historic orders',
    description:
      'Returns all previously created orders. Optionally filter by order type (BUY or SELL).',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: OrderType,
    description: 'Filter by order type',
  })
  @ApiResponse({
    status: 200,
    description: 'List of historic orders',
    type: [OrderResponseDto],
  })
  getOrders(@Query('type') type?: OrderType): OrderResponseDto[] {
    return this.ordersService.getOrders(type);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a specific order by ID',
    description: 'Returns a single order by its unique identifier.',
  })
  @ApiParam({
    name: 'id',
    description: 'Order UUID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @ApiResponse({
    status: 200,
    description: 'Order found',
    type: OrderResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Order not found' })
  getOrderById(@Param('id') id: string): OrderResponseDto {
    const order = this.ordersService.getOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order with ID "${id}" not found`);
    }
    return order;
  }
}
