# Order Splitter API

A production-ready REST API built with **NestJS + TypeScript** that splits investment orders across model portfolios for robo-advisor integrations.

## Features

- **Order Splitting** — Split a total investment amount across a model portfolio based on percentage allocations
- **Historic Orders** — Retrieve and filter past orders
- **Configurable Precision** — Internally configurable decimal places for share quantities
- **Flexible Pricing** — Default $100 stock price with optional per-stock market price override
- **BUY/SELL Support** — Full support for both order types
- **Market-Day Scheduling** — Automatic execution date calculation (Mon–Fri)
- **Swagger Documentation** — Interactive API docs at `/api/docs`
- **Production Features** — Helmet, rate limiting, health checks, CORS

## Tech Stack

| Package                                 | Purpose                       |
| --------------------------------------- | ----------------------------- |
| `@nestjs/core`                          | Application framework         |
| `@nestjs/config`                        | Configuration management      |
| `@nestjs/swagger`                       | OpenAPI/Swagger documentation |
| `@nestjs/throttler`                     | Rate limiting (100 req/min)   |
| `@nestjs/terminus`                      | Health check endpoint         |
| `class-validator` / `class-transformer` | Request DTO validation        |
| `helmet`                                | Security HTTP headers         |

## Prerequisites

- **Node.js** >= 18.x
- **npm** >= 9.x

## Getting Started

```bash
# Install dependencies
npm install

# Start in development mode (with hot reload)
npm run start:dev

# Or production build
npm run build
npm run start:prod
```

The server starts on `http://localhost:3000` by default.

## Configuration

Environment variables (all optional — sensible defaults are provided):

| Variable                  | Default | Description                         |
| ------------------------- | ------- | ----------------------------------- |
| `PORT`                    | `3000`  | Server port                         |
| `DEFAULT_STOCK_PRICE`     | `100`   | Default price for stocks (USD)      |
| `QUANTITY_DECIMAL_PLACES` | `3`     | Decimal places for share quantities |

```bash
# Example: Run with 7 decimal places and custom price
QUANTITY_DECIMAL_PLACES=7 DEFAULT_STOCK_PRICE=150 npm run start:dev
```

## API Endpoints

| Method | Endpoint                  | Description              |
| ------ | ------------------------- | ------------------------ |
| `POST` | `/api/v1/orders`          | Create a split order     |
| `GET`  | `/api/v1/orders`          | List all historic orders |
| `GET`  | `/api/v1/orders?type=BUY` | Filter orders by type    |
| `GET`  | `/api/v1/orders/:id`      | Get a specific order     |
| `GET`  | `/health`                 | Health check             |
| `GET`  | `/api/docs`               | Swagger UI               |

> 💡 A ready-to-import **Postman collection** is included at [`postman_collection.json`](./postman_collection.json) with example requests for all endpoints.

## Request Examples

### Create a BUY Order

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "type": "BUY",
    "totalAmount": 100,
    "portfolio": [
      { "symbol": "AAPL", "percentage": 60 },
      { "symbol": "TSLA", "percentage": 40 }
    ]
  }'
```

**Response:**

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "type": "BUY",
  "totalAmount": 100,
  "executionDate": "2026-02-16",
  "orders": [
    {
      "symbol": "AAPL",
      "amount": 60,
      "quantity": 0.6,
      "price": 100
    },
    {
      "symbol": "TSLA",
      "amount": 40,
      "quantity": 0.4,
      "price": 100
    }
  ],
  "createdAt": "2026-02-15T12:00:00.000Z"
}
```

### Create an Order with Custom Prices

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "type": "BUY",
    "totalAmount": 1000,
    "portfolio": [
      { "symbol": "AAPL", "percentage": 50, "price": 175.25 },
      { "symbol": "GOOG", "percentage": 30, "price": 140.50 },
      { "symbol": "MSFT", "percentage": 20, "price": 420.00 }
    ]
  }'
```

### Create a SELL Order

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "type": "SELL",
    "totalAmount": 500,
    "portfolio": [
      { "symbol": "AAPL", "percentage": 100 }
    ]
  }'
```

### Get All Historic Orders

```bash
curl http://localhost:3000/api/v1/orders
```

### Filter Orders by Type

```bash
curl "http://localhost:3000/api/v1/orders?type=BUY"
```

### Get Order by ID

```bash
curl http://localhost:3000/api/v1/orders/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

### Health Check

```bash
curl http://localhost:3000/health
```

## Testing

```bash
# Run unit tests
npm run test

# Run tests with coverage
npm run test:cov

# Run tests in watch mode
npm run test:watch
```

## Project Structure

```
src/
├── config/
│   └── configuration.ts          # App configuration (prices, decimals, port)
├── common/
│   ├── interceptors/
│   │   └── logging.interceptor.ts  # Response time logging
│   └── filters/
│       └── http-exception.filter.ts # Global error handling
├── orders/
│   ├── dto/
│   │   ├── create-order.dto.ts     # Request validation
│   │   └── order-response.dto.ts   # Response schema
│   ├── interfaces/
│   │   └── order.interface.ts      # TypeScript interfaces
│   ├── orders.controller.ts        # REST endpoints
│   ├── orders.service.ts           # Business logic
│   ├── orders.module.ts
│   ├── orders.service.spec.ts      # Service tests
│   └── orders.controller.spec.ts   # Controller tests
├── storage/
│   ├── storage.service.ts          # In-memory data store
│   ├── storage.module.ts
│   └── storage.service.spec.ts     # Storage tests
├── health/
│   ├── health.controller.ts        # Health check endpoint
│   └── health.module.ts
├── app.module.ts                   # Root module
└── main.ts                         # Bootstrap with middleware
```

## Production-Level Improvements

| Feature               | Description                                                                |
| --------------------- | -------------------------------------------------------------------------- |
| **Helmet**            | Adds security HTTP headers to prevent common web vulnerabilities           |
| **Rate Limiting**     | Throttles requests to 100/minute per IP to prevent API abuse               |
| **Global Validation** | Whitelist-based DTO validation rejects unknown fields                      |
| **Exception Filter**  | Consistent JSON error responses with timestamps                            |
| **Response Logging**  | All response times logged in ms for performance monitoring                 |
| **Health Checks**     | `/health` endpoint with memory heap monitoring for container orchestration |
| **CORS**              | Cross-origin resource sharing enabled                                      |
| **API Versioning**    | `/api/v1/` prefix for backward-compatible API evolution                    |
| **Graceful Shutdown** | Proper cleanup on SIGTERM for zero-downtime deployments                    |
