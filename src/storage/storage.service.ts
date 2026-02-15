import { Injectable } from '@nestjs/common';
import { Order } from '../orders/interfaces/order.interface';

@Injectable()
export class StorageService {
  private readonly orders = new Map<string, Order>();

  save(order: Order): Order {
    this.orders.set(order.id, order);
    return order;
  }

  findAll(): Order[] {
    return Array.from(this.orders.values());
  }

  findById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  clear(): void {
    this.orders.clear();
  }
}
