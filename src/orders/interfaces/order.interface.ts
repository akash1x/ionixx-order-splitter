export enum OrderType {
  BUY = 'BUY',
  SELL = 'SELL',
}

export interface StockOrder {
  symbol: string;
  amount: number;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  type: OrderType;
  totalAmount: number;
  executionDate: string;
  orders: StockOrder[];
  createdAt: string;
}
