# PayDost — Full-Stack Peer-to-Peer Digital Wallet

PayDost is a full-stack peer-to-peer digital wallet application built with **Java 21 & Spring Boot 3** on the backend and **React, Vite & Tailwind CSS** on the frontend. It demonstrates stateless JWT authentication, atomic `@Transactional` money transfers, Redis-backed rate limiting and idempotency caching, and containerized multi-service deployment.

---

## Tech Stack

### Backend
- **Java 21** & **Spring Boot 3.3.2** (Web, Data JPA, Security, Validation)
- **MySQL 8.0** (Users, Wallets, Transactions)
- **Redis 7** (Login rate limiting & transfer idempotency caching)
- **JJWT 0.12.6** (Stateless HMAC-SHA JWT authentication)
- **Springdoc OpenAPI (Swagger)** (Interactive API documentation)
- **JUnit 5, Mockito & H2** (Unit & integration testing)

### Frontend
- **React 18** (JavaScript) & **Vite 6**
- **Tailwind CSS 3** (Navy, White & Emerald Green fintech theme)
- **React Router 6** (Protected & public routes)
- **Axios** (Centralized HTTP client with JWT & session-expiry interceptors)
- **Lucide React** & **Context API**

### DevOps
- **Docker & Docker Compose** (Multi-stage Maven + Nginx builds, MySQL, Redis)

---

## Core Features

### Backend
- **Stateless JWT Authentication:** User identity is always resolved from `SecurityContextHolder` (JWT subject), preventing client-side ID spoofing.
- **BigDecimal Precision:** All wallet balances and transfer amounts use `BigDecimal(19, 2)` to avoid floating-point rounding errors.
- **Atomic `@Transactional` Transfers:** Sender debit, receiver credit, and transaction logging commit or roll back together.
- **Idempotency (Redis + MySQL):** Client-generated UUID `referenceId` values prevent duplicate debits on retries (Redis fast cache + MySQL `UNIQUE` constraint).
- **Redis Login Rate Limiting:** Limits failed login attempts per email (`5` attempts per `60s` window → `429 Too Many Requests`).
- **Centralized Error Handling:** `@ControllerAdvice` maps validation, auth, rate-limit, insufficient-balance, and not-found errors to consistent JSON payloads.

### Frontend
- **Authentication:** Registration, login, protected routes, expired-session detection, and logout.
- **Dashboard:** User greeting, available wallet balance card, quick summary metrics, and recent transactions.
- **Send Money:** Recipient & amount validation (up to 2 decimal places), confirmation step, client-generated `referenceId`, duplicate-submission lock, and safe handling of uncertain network errors without automatic retries.
- **Transaction History:** Paginated incoming/outgoing history with direction filter tabs, counterparty email, amount, date, status badge, and copyable reference IDs.

---

## Project Architecture

```text
paydost/
├── src/main/java/com/example/paydost/
│   ├── config/          # SecurityConfig (CORS, JWT filter chain), RedisConfig
│   ├── controller/      # AuthController, WalletController, TransactionController
│   ├── dto/             # Request/Response DTOs with Jakarta Bean Validation
│   ├── exception/       # GlobalExceptionHandler & domain exceptions
│   ├── model/           # User, Wallet, Transaction, TransactionStatus
│   ├── repository/      # JPA repositories
│   ├── security/        # JwtUtil, JwtAuthFilter, CustomUserDetailsService
│   └── service/         # UserService, WalletService, TransactionService, RateLimitingService
├── frontend/
│   ├── Dockerfile       # Multi-stage Node build -> Nginx static + /api reverse proxy
│   ├── nginx.conf
│   └── src/
│       ├── api/         # apiClient, authService, walletService, transactionService
│       ├── components/  # Reusable UI, layout, and transaction components
│       ├── context/     # AuthContext (JWT session & wallet state)
│       ├── pages/       # Login, Register, Dashboard, SendMoney, Transactions
│       └── utils/       # INR currency, date, UUID, and transaction helpers
├── docs/
│   └── frontend-integration.md
└── docker-compose.yml   # app (:8080), frontend (:3000), mysql (:3306), redis (:6379)
```

---

## API Documentation (Swagger)

When the backend is running, explore and test all endpoints at:

- **Swagger UI:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **OpenAPI Spec:** [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

### Endpoint Summary
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user & create `0.00` wallet |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/wallet/balance` | Bearer JWT | Get user info & wallet balance |
| `POST` | `/api/wallet/add-money` | Bearer JWT | Add funds to wallet |
| `POST` | `/api/transactions/transfer` | Bearer JWT | Atomic, idempotent P2P transfer |
| `GET` | `/api/transactions/history` | Bearer JWT | Paginated transaction history |

---

## Running with Docker Compose (Recommended)

1. Copy `.env.example` to `.env` and set your credentials (`JWT_SECRET` must be Base64-encoded, at least 256 bits):
   ```bash
   cp .env.example .env
   ```
2. Build and start the full stack (Frontend, Backend, MySQL, Redis):
   ```bash
   docker-compose up --build
   ```
3. Access the application:
   - **Frontend UI:** `http://localhost:3000` (Nginx proxies `/api/*` to the backend)
   - **Backend API:** `http://localhost:8080`
   - **Swagger UI:** `http://localhost:8080/swagger-ui.html`

---

## Running Locally (Manual Setup)

### Prerequisites
- **Java 21**, **Node.js 20+**, **MySQL 8.0**, and **Redis 7** (optional in local dev; falls back to MySQL if unavailable).

### 1. Backend
1. Ensure MySQL is running and database `paydost_db` exists (or pass `createDatabaseIfNotExist=true` in `SPRING_DATASOURCE_URL`).
2. Set environment variables from `.env` (`DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ORIGIN=http://localhost:3000`).
3. Run tests and start the server:
   ```bash
   ./mvnw test
   ./mvnw spring-boot:run -Dspring-boot.run.main-class=com.example.paydost.PayDostApplication
   ```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## Known Limitations

- **Add Money UI:** `POST /api/wallet/add-money` is implemented in the backend and `walletService.js`, but no top-up UI modal is currently exposed in the frontend.
- **No Password Reset / Email Verification:** Not implemented in the backend.
- **Client-Side History Filter Tabs:** On the Transaction History page, the `All` / `Incoming` / `Outgoing` tabs filter the currently loaded page (`size=10`), as the backend history endpoint does not yet accept a direction query parameter.
- **Duplicate Main Class in Repo:** Both `com.example.paydost.PayDostApplication` and `com.vansh.paydost.PaydostApplication` exist in `src/main/java`, so `spring-boot:run` requires `-Dspring-boot.run.main-class=com.example.paydost.PayDostApplication`.
