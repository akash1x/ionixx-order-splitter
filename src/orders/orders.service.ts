import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, StockOrder, OrderType } from './interfaces/order.interface';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class OrdersService {
  constructor(
    private readonly configService: ConfigService,
    private readonly storageService: StorageService,
  ) {}

  splitOrder(createOrderDto: CreateOrderDto): Order {
    this.validatePortfolioAllocations(createOrderDto.portfolio);

    const defaultPrice =
      this.configService.get<number>('defaultStockPrice') ?? 100;
    const decimalPlaces =
      this.configService.get<number>('quantityDecimalPlaces') ?? 3;

    const stockOrders: StockOrder[] = createOrderDto.portfolio.map((stock) => {
      const amount = this.roundToDecimals(
        createOrderDto.totalAmount * (stock.percentage / 100),
        2,
      );
      const price = stock.price ?? defaultPrice;
      const quantity = this.roundToDecimals(amount / price, decimalPlaces);

      return {
        symbol: stock.symbol.toUpperCase(),
        amount,
        quantity,
        price,
      };
    });

    const order: Order = {
      id: randomUUID(),
      type: createOrderDto.type,
      totalAmount: createOrderDto.totalAmount,
      executionDate: this.getNextMarketOpenDate(),
      orders: stockOrders,
      createdAt: new Date().toISOString(),
    };

    this.storageService.save(order);
    return order;
  }

  getOrders(type?: OrderType): Order[] {
    let orders = this.storageService.findAll();

    if (type) {
      orders = orders.filter((order) => order.type === type);
    }

    return orders;
  }

  getOrderById(id: string): Order | undefined {
    return this.storageService.findById(id);
  }

  /**
   * Validates that portfolio allocation percentages sum to exactly 100.
   * Uses a tolerance of 0.01 to accommodate floating-point arithmetic.
   */
  validatePortfolioAllocations(portfolio: { percentage: number }[]): void {
    const totalPercentage = portfolio.reduce(
      (sum, stock) => sum + stock.percentage,
      0,
    );

    if (Math.abs(totalPercentage - 100) > 0.01) {
      throw new BadRequestException(
        `Portfolio allocations must sum to 100%. Current total: ${totalPercentage}%`,
      );
    }
  }

  /**
   * Returns the next market-open date (Mon–Fri) as an ISO date string.
   * Saturday → next Monday, Sunday → next Monday, weekdays → today.
   *
   * Note: All calculations use UTC to avoid server-timezone side-effects.
   * In production, this should be pinned to the target market's timezone
   * (e.g., Asia/Kolkata for NSE/BSE) with a holiday calendar service.
   */
  getNextMarketOpenDate(date?: Date): string {
    const now = date ?? new Date();
    const dayOfWeek = now.getUTCDay(); // 0=Sun, 6=Sat

    if (dayOfWeek === 6) {
      // Saturday → next Monday
      now.setUTCDate(now.getUTCDate() + 2);
    } else if (dayOfWeek === 0) {
      // Sunday → next Monday
      now.setUTCDate(now.getUTCDate() + 1);
    }

    return now.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  /**
   * Rounds a number to the specified number of decimal places.
   * Uses Math.floor-based truncation for share quantities to avoid
   * over-purchasing due to rounding up.
   */
  roundToDecimals(value: number, decimals: number): number {
    const factor = Math.pow(10, decimals);
    return Math.floor(value * factor) / factor;
  }
}
