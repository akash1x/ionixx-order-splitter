# ANSWERS

## What was your approach (thought process) to tackling this project?

I started by carefully reading through all three layers of requirements (functional, technical, bonus) and identifying both the explicit requirements and the implicit design decisions needed.

**Step 1: API Design First**  
Before writing any code, I designed the REST API contract — endpoints, request/response schemas, and HTTP status codes. This gave me a clear target to implement against.

**Step 2: Architecture Decisions**  
I chose NestJS with TypeScript for its modular architecture, built-in dependency injection, and first-class TypeScript support. Key architectural decisions:

- **Modular structure**: Separated concerns into distinct modules (Orders, Storage, Health, Config)
- **In-memory storage as a service**: Abstracted storage behind an injectable service, making it easy to swap for a database later
- **Configuration centralization**: Used `@nestjs/config` for all tunable parameters (default stock price, decimal precision, port)
- **Global middleware approach**: Registered validation, exception handling, and logging at the application level rather than per-route

**Step 3: Business Logic**  
The order splitting calculation is straightforward, but I made two deliberate choices:

- Used `Math.floor`-based truncation instead of rounding to prevent over-purchasing (buying more shares than the allocated budget allows)
- Added a 0.01 tolerance for portfolio percentage validation to handle floating-point arithmetic gracefully

**Step 4: Production Hardening**  
Added security (Helmet), rate limiting (Throttler), health checks, and structured error handling — features that distinguish a production API from a prototype.

**Step 5: Testing & Documentation**  
Wrote comprehensive unit tests (43 test cases) covering happy paths, edge cases, and error conditions, then documented everything in this file and the README.

---

## What assumptions did you make?

1. **Market days only (no holidays)**: Execution date calculation only considers weekdays (Mon–Fri). Public market holidays (e.g., Thanksgiving, Christmas) are not accounted for — this would require a holiday calendar service in production.

2. **Execution dates are calculated in UTC**: All date calculations use UTC to avoid inconsistent results across server timezones. In a production environment, this should be pinned to the target market's timezone (e.g., Asia/Kolkata for NSE/BSE) to accurately determine market open days relative to the exchange's local time.

3. **Same-day execution for weekdays**: If an order is placed on a weekday, it executes the same day. There's no cutoff time for same-day execution.

4. **Portfolio percentages must sum to 100%**: With a tolerance of 0.01 to account for floating-point arithmetic (e.g., 33.33 + 33.34 + 33.33 = 100.00).

5. **Floor-based quantity rounding**: Share quantities are truncated (floored) rather than rounded to prevent over-purchasing. For example, if $33.33 buys 0.33333... shares at $100, we report 0.333 (with 3 decimal places) rather than rounding up.

6. **Stock symbols are arbitrary strings**: No validation against real stock exchanges. Symbols are normalized to uppercase.

7. **No authentication required**: The challenge doesn't mention user authentication, so the API is open. In production, this would be secured with API keys or OAuth.

8. **Data loss on restart is expected**: The requirement explicitly states "data should not survive application restart," so in-memory storage (Map) is intentional.

9. **Default stock price applies globally**: The $100 default price applies to all stocks that don't have a custom price provided in the request.

---

## What challenges did you face when creating your solution?

1. **Floating-point precision**: JavaScript's floating-point arithmetic can produce unexpected results (e.g., `0.1 + 0.2 = 0.30000000000000004`). I addressed this by:
   - Using `Math.floor` with a multiplication factor for truncation
   - Adding tolerance in percentage validation
   - Rounding dollar amounts to 2 decimal places

2. **UUID package ESM compatibility**: The `uuid` package uses ESM exports which are incompatible with Jest's default CommonJS module resolution. Solved by switching to Node.js built-in `crypto.randomUUID()`.

3. **Ambiguity in "when to execute"**: The requirement says to return when orders should be executed. I interpreted this as the next market-open day (Mon–Fri). An alternative interpretation could be a specific datetime, but a date-only response seemed most practical for daily market operations.

4. **Decimal places configuration scope**: The requirement says "internally configurable" which I interpreted as an environment variable / app configuration rather than a per-request parameter. This allows the platform team to control precision without exposing it to API consumers.

---

## If you were to migrate your code from its current standalone format to a fully functional production environment, what are some changes and controls you would put in place?

### Security Controls

- **Authentication & Authorization**: Implement API key or OAuth 2.0 authentication with role-based access control
- **Input sanitization**: Add additional sanitization beyond class-validator for XSS and injection protection
- **TLS/HTTPS**: Enforce HTTPS in production with proper certificate management
- **API key rotation**: Implement key rotation mechanisms for partner API keys
- **Audit logging**: Log all order operations with partner identity for compliance

### Data & Storage

- **Persistent database**: Replace in-memory Map with PostgreSQL or MongoDB for data durability
- **Database migrations**: Use TypeORM or Prisma for schema versioning
- **Data encryption**: Encrypt sensitive financial data at rest
- **Backup & recovery**: Implement automated backups with point-in-time recovery

### Infrastructure

- **Container orchestration**: Dockerize the application and deploy with Kubernetes
- **Load balancing**: Deploy behind a load balancer with multiple replicas
- **CI/CD pipeline**: Automated testing, building, and deployment (GitHub Actions)
- **Environment management**: Separate configurations for dev, staging, and production

### Monitoring & Observability

- **APM integration**: Integrate with Datadog, New Relic, or OpenTelemetry for distributed tracing
- **Structured logging**: Replace console logging with JSON-formatted logs (Winston, Pino) shipped to ELK/Splunk
- **Alerting**: Set up alerts for error rates, latency spikes, and health check failures
- **Metrics dashboard**: Grafana dashboards for order volume, response times, and error rates

### Reliability

- **Circuit breakers**: If integrating with external stock price APIs, add circuit breakers (e.g., using `opossum`)
- **Idempotency keys**: Prevent duplicate order creation from retried requests
- **Queue-based processing**: Use message queues (RabbitMQ, SQS) for asynchronous order processing
- **Caching**: Redis for frequently accessed data (stock prices, portfolio configurations)

### Compliance

- **Rate limiting per partner**: Different rate limits based on partner tier
- **Request/response logging**: Full audit trail with redaction of sensitive fields
- **Data retention policies**: Automated data lifecycle management per regulatory requirements

---

## If you've used LLMs to solve the challenge, describe how and where you've used it

Yes, I used an LLM (AI coding assistant) as a pair programming partner throughout this project. Here's how:

1. **Architecture Planning**: Used the LLM to brainstorm the module structure, validate API design decisions, and generate the initial project plan (PRD). This saved time on researching NestJS best practices and helped identify edge cases early.

2. **Code Generation**: The LLM helped generate boilerplate code — DTOs with validation decorators, Swagger annotations, module wiring, and test scaffolding. This accelerated development significantly while I focused on reviewing and refining the business logic.

3. **Test Case Ideation**: The LLM suggested edge cases I might have missed, such as floating-point tolerance in percentage validation, weekend date boundary handling, and single-stock portfolios.

4. **Debugging**: When the `uuid` package caused ESM/Jest compatibility issues, the LLM quickly identified the root cause and suggested switching to `crypto.randomUUID()` as a cleaner solution.

5. **Documentation**: The README file was drafted with LLM assistance, then reviewed and refined to ensure accuracy and completeness.

**My approach to LLM usage**: I treat LLMs as a senior colleague doing pair programming. They can draft code and suggest approaches, but I review every line, verify the logic, make corrections, and ensure the final product meets my quality standards. The LLM accelerated the implementation from hours to minutes, but the architectural decisions and quality bar were mine to set.
