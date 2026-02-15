import { StorageService } from './storage.service';
import { Order, OrderType } from '../orders/interfaces/order.interface';

describe('StorageService', () => {
  let service: StorageService;

  const createMockOrder = (id: string): Order => ({
    id,
    type: OrderType.BUY,
    totalAmount: 100,
    executionDate: '2026-02-16',
    orders: [{ symbol: 'AAPL', amount: 100, quantity: 1, price: 100 }],
    createdAt: new Date().toISOString(),
  });

  beforeEach(() => {
    service = new StorageService();
  });

  describe('save', () => {
    it('should save and return the order', () => {
      const order = createMockOrder('order-1');
      const result = service.save(order);

      expect(result).toEqual(order);
    });

    it('should overwrite existing order with same id', () => {
      const order1 = createMockOrder('order-1');
      const order2 = { ...createMockOrder('order-1'), totalAmount: 200 };

      service.save(order1);
      service.save(order2);

      const found = service.findById('order-1');
      expect(found!.totalAmount).toBe(200);
    });
  });

  describe('findAll', () => {
    it('should return all stored orders', () => {
      service.save(createMockOrder('order-1'));
      service.save(createMockOrder('order-2'));
      service.save(createMockOrder('order-3'));

      const orders = service.findAll();
      expect(orders).toHaveLength(3);
    });

    it('should return empty array when no orders exist', () => {
      const orders = service.findAll();
      expect(orders).toHaveLength(0);
    });
  });

  describe('findById', () => {
    it('should return order by id', () => {
      const order = createMockOrder('order-1');
      service.save(order);

      const found = service.findById('order-1');
      expect(found).toEqual(order);
    });

    it('should return undefined for non-existent id', () => {
      const found = service.findById('non-existent');
      expect(found).toBeUndefined();
    });
  });

  describe('clear', () => {
    it('should remove all orders', () => {
      service.save(createMockOrder('order-1'));
      service.save(createMockOrder('order-2'));

      service.clear();

      expect(service.findAll()).toHaveLength(0);
    });
  });
});
