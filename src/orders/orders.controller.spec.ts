import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrderType, Order } from './interfaces/order.interface';
import { CreateOrderDto } from './dto/create-order.dto';

describe('OrdersController', () => {
  let controller: OrdersController;
  let service: OrdersService;

  const mockOrder: Order = {
    id: 'test-uuid-123',
    type: OrderType.BUY,
    totalAmount: 100,
    executionDate: '2026-02-16',
    orders: [
      { symbol: 'AAPL', amount: 60, quantity: 0.6, price: 100 },
      { symbol: 'TSLA', amount: 40, quantity: 0.4, price: 100 },
    ],
    createdAt: '2026-02-15T12:00:00.000Z',
  };

  const mockOrdersService = {
    splitOrder: jest.fn().mockReturnValue(mockOrder),
    getOrders: jest.fn().mockReturnValue([mockOrder]),
    getOrderById: jest.fn().mockReturnValue(mockOrder),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: OrdersService,
          useValue: mockOrdersService,
        },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
    service = module.get<OrdersService>(OrdersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create and return a split order', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [
          { symbol: 'AAPL', percentage: 60 },
          { symbol: 'TSLA', percentage: 40 },
        ],
      };

      const result = controller.createOrder(dto);

      expect(service.splitOrder).toHaveBeenCalledWith(dto);
      expect(result).toEqual(mockOrder);
      expect(result.orders).toHaveLength(2);
    });
  });

  describe('getOrders', () => {
    it('should return all orders without filter', () => {
      const result = controller.getOrders();

      expect(service.getOrders).toHaveBeenCalledWith(undefined);
      expect(result).toEqual([mockOrder]);
    });

    it('should pass type filter to service', () => {
      controller.getOrders(OrderType.BUY);

      expect(service.getOrders).toHaveBeenCalledWith(OrderType.BUY);
    });

    it('should pass SELL type filter to service', () => {
      controller.getOrders(OrderType.SELL);

      expect(service.getOrders).toHaveBeenCalledWith(OrderType.SELL);
    });
  });

  describe('getOrderById', () => {
    it('should return an order when found', () => {
      const result = controller.getOrderById('test-uuid-123');

      expect(service.getOrderById).toHaveBeenCalledWith('test-uuid-123');
      expect(result).toEqual(mockOrder);
    });

    it('should throw NotFoundException when order not found', () => {
      mockOrdersService.getOrderById.mockReturnValueOnce(undefined);

      expect(() => controller.getOrderById('non-existent')).toThrow(
        NotFoundException,
      );
    });
  });
});
