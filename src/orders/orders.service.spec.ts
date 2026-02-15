import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { StorageService } from '../storage/storage.service';
import { OrderType } from './interfaces/order.interface';
import { CreateOrderDto } from './dto/create-order.dto';

describe('OrdersService', () => {
  let service: OrdersService;
  let storageService: StorageService;

  const mockConfigService = {
    get: jest.fn((key: string): number => {
      const config: Record<string, number> = {
        defaultStockPrice: 100,
        quantityDecimalPlaces: 3,
      };
      return config[key] ?? 0;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        StorageService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    storageService = module.get<StorageService>(StorageService);
  });

  afterEach(() => {
    storageService.clear();
    jest.clearAllMocks();
  });

  describe('splitOrder', () => {
    it('should correctly split a BUY order across portfolio', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [
          { symbol: 'AAPL', percentage: 60 },
          { symbol: 'TSLA', percentage: 40 },
        ],
      };

      const result = service.splitOrder(dto);

      expect(result.type).toBe(OrderType.BUY);
      expect(result.totalAmount).toBe(100);
      expect(result.orders).toHaveLength(2);

      const aaplOrder = result.orders.find((o) => o.symbol === 'AAPL');
      const tslaOrder = result.orders.find((o) => o.symbol === 'TSLA');

      expect(aaplOrder!.amount).toBe(60);
      expect(aaplOrder!.quantity).toBe(0.6);
      expect(aaplOrder!.price).toBe(100);

      expect(tslaOrder!.amount).toBe(40);
      expect(tslaOrder!.quantity).toBe(0.4);
      expect(tslaOrder!.price).toBe(100);
    });

    it('should correctly split a SELL order', () => {
      const dto: CreateOrderDto = {
        type: OrderType.SELL,
        totalAmount: 200,
        portfolio: [
          { symbol: 'GOOG', percentage: 50 },
          { symbol: 'MSFT', percentage: 50 },
        ],
      };

      const result = service.splitOrder(dto);

      expect(result.type).toBe(OrderType.SELL);
      expect(result.orders[0].amount).toBe(100);
      expect(result.orders[1].amount).toBe(100);
    });

    it('should use custom price when provided', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [
          { symbol: 'AAPL', percentage: 60, price: 150 },
          { symbol: 'TSLA', percentage: 40 },
        ],
      };

      const result = service.splitOrder(dto);

      const aaplOrder = result.orders.find((o) => o.symbol === 'AAPL');
      const tslaOrder = result.orders.find((o) => o.symbol === 'TSLA');

      expect(aaplOrder!.price).toBe(150);
      expect(aaplOrder!.quantity).toBe(0.4); // 60 / 150 = 0.4

      expect(tslaOrder!.price).toBe(100); // default price
      expect(tslaOrder!.quantity).toBe(0.4); // 40 / 100 = 0.4
    });

    it('should round quantities to configured decimal places', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [
          { symbol: 'AAPL', percentage: 33 },
          { symbol: 'TSLA', percentage: 34 },
          { symbol: 'GOOG', percentage: 33 },
        ],
      };

      const result = service.splitOrder(dto);

      // 33 / 100 = 0.33, should be rounded to 3 decimal places
      result.orders.forEach((order) => {
        const decimals = order.quantity.toString().split('.')[1]?.length ?? 0;
        expect(decimals).toBeLessThanOrEqual(3);
      });
    });

    it('should respect different decimal place configurations', () => {
      mockConfigService.get.mockImplementation((key: string) => {
        if (key === 'defaultStockPrice') return 100;
        if (key === 'quantityDecimalPlaces') return 7;
        return 0;
      });

      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [
          { symbol: 'AAPL', percentage: 33.3333333 },
          { symbol: 'TSLA', percentage: 66.6666667 },
        ],
      };

      const result = service.splitOrder(dto);

      result.orders.forEach((order) => {
        const decimals = order.quantity.toString().split('.')[1]?.length ?? 0;
        expect(decimals).toBeLessThanOrEqual(7);
      });
    });

    it('should convert symbols to uppercase', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [
          { symbol: 'aapl', percentage: 50 },
          { symbol: 'tsla', percentage: 50 },
        ],
      };

      const result = service.splitOrder(dto);

      expect(result.orders[0].symbol).toBe('AAPL');
      expect(result.orders[1].symbol).toBe('TSLA');
    });

    it('should generate a valid UUID for the order id', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };

      const result = service.splitOrder(dto);

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      expect(result.id).toMatch(uuidRegex);
    });

    it('should set a valid createdAt timestamp', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };

      const result = service.splitOrder(dto);

      expect(new Date(result.createdAt).toISOString()).toBe(result.createdAt);
    });

    it('should store the order in storage', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };

      const result = service.splitOrder(dto);
      const stored = storageService.findById(result.id);

      expect(stored).toEqual(result);
    });

    it('should handle single stock portfolio', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 500,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };

      const result = service.splitOrder(dto);

      expect(result.orders).toHaveLength(1);
      expect(result.orders[0].amount).toBe(500);
      expect(result.orders[0].quantity).toBe(5);
    });

    it('should handle large portfolio with many stocks', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 1000,
        portfolio: [
          { symbol: 'AAPL', percentage: 20 },
          { symbol: 'TSLA', percentage: 20 },
          { symbol: 'GOOG', percentage: 20 },
          { symbol: 'MSFT', percentage: 20 },
          { symbol: 'AMZN', percentage: 20 },
        ],
      };

      const result = service.splitOrder(dto);

      expect(result.orders).toHaveLength(5);
      result.orders.forEach((order) => {
        expect(order.amount).toBe(200);
        expect(order.quantity).toBe(2);
      });
    });
  });

  describe('validatePortfolioAllocations', () => {
    it('should throw BadRequestException when percentages do not sum to 100', () => {
      const portfolio = [{ percentage: 60 }, { percentage: 30 }];

      expect(() => service.validatePortfolioAllocations(portfolio)).toThrow(
        BadRequestException,
      );
    });

    it('should not throw when percentages sum to exactly 100', () => {
      const portfolio = [{ percentage: 60 }, { percentage: 40 }];

      expect(() =>
        service.validatePortfolioAllocations(portfolio),
      ).not.toThrow();
    });

    it('should handle floating point tolerance', () => {
      const portfolio = [
        { percentage: 33.33 },
        { percentage: 33.34 },
        { percentage: 33.33 },
      ];

      expect(() =>
        service.validatePortfolioAllocations(portfolio),
      ).not.toThrow();
    });

    it('should throw when total exceeds 100', () => {
      const portfolio = [{ percentage: 60 }, { percentage: 50 }];

      expect(() => service.validatePortfolioAllocations(portfolio)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('getNextMarketOpenDate', () => {
    it('should return same day for Monday (UTC)', () => {
      const monday = new Date('2026-02-16T00:00:00Z'); // Monday UTC
      const result = service.getNextMarketOpenDate(monday);
      expect(result).toBe('2026-02-16');
    });

    it('should return same day for Friday (UTC)', () => {
      const friday = new Date('2026-02-20T00:00:00Z'); // Friday UTC
      const result = service.getNextMarketOpenDate(friday);
      expect(result).toBe('2026-02-20');
    });

    it('should return next Monday for Saturday (UTC)', () => {
      const saturday = new Date('2026-02-21T00:00:00Z'); // Saturday UTC
      const result = service.getNextMarketOpenDate(saturday);
      expect(result).toBe('2026-02-23'); // Monday
    });

    it('should return next Monday for Sunday (UTC)', () => {
      const sunday = new Date('2026-02-22T00:00:00Z'); // Sunday UTC
      const result = service.getNextMarketOpenDate(sunday);
      expect(result).toBe('2026-02-23'); // Monday
    });

    it('should return same day for Wednesday (UTC)', () => {
      const wednesday = new Date('2026-02-18T00:00:00Z');
      const result = service.getNextMarketOpenDate(wednesday);
      expect(result).toBe('2026-02-18');
    });
  });

  describe('roundToDecimals', () => {
    it('should round to 3 decimal places', () => {
      expect(service.roundToDecimals(0.123456, 3)).toBe(0.123);
    });

    it('should round to 7 decimal places', () => {
      expect(service.roundToDecimals(0.12345678, 7)).toBe(0.1234567);
    });

    it('should floor rather than round up', () => {
      expect(service.roundToDecimals(0.9999, 3)).toBe(0.999);
    });

    it('should handle whole numbers', () => {
      expect(service.roundToDecimals(5.0, 3)).toBe(5);
    });

    it('should handle zero decimal places', () => {
      expect(service.roundToDecimals(5.678, 0)).toBe(5);
    });
  });

  describe('getOrders', () => {
    it('should return all orders', () => {
      const dto1: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };
      const dto2: CreateOrderDto = {
        type: OrderType.SELL,
        totalAmount: 200,
        portfolio: [{ symbol: 'TSLA', percentage: 100 }],
      };

      service.splitOrder(dto1);
      service.splitOrder(dto2);

      const orders = service.getOrders();
      expect(orders).toHaveLength(2);
    });

    it('should filter orders by type', () => {
      const dto1: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };
      const dto2: CreateOrderDto = {
        type: OrderType.SELL,
        totalAmount: 200,
        portfolio: [{ symbol: 'TSLA', percentage: 100 }],
      };

      service.splitOrder(dto1);
      service.splitOrder(dto2);

      const buyOrders = service.getOrders(OrderType.BUY);
      expect(buyOrders).toHaveLength(1);
      expect(buyOrders[0].type).toBe(OrderType.BUY);

      const sellOrders = service.getOrders(OrderType.SELL);
      expect(sellOrders).toHaveLength(1);
      expect(sellOrders[0].type).toBe(OrderType.SELL);
    });

    it('should return empty array when no orders exist', () => {
      const orders = service.getOrders();
      expect(orders).toHaveLength(0);
    });
  });

  describe('getOrderById', () => {
    it('should return an order by ID', () => {
      const dto: CreateOrderDto = {
        type: OrderType.BUY,
        totalAmount: 100,
        portfolio: [{ symbol: 'AAPL', percentage: 100 }],
      };

      const created = service.splitOrder(dto);
      const found = service.getOrderById(created.id);

      expect(found).toEqual(created);
    });

    it('should return undefined for non-existent ID', () => {
      const result = service.getOrderById('non-existent-id');
      expect(result).toBeUndefined();
    });
  });
});
