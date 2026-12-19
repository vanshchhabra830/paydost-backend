# PayDost — Frontend Integration Guide

> **Purpose:** Single source of truth for the PayDost backend API contracts, authentication rules, known nuances, and frontend architecture so any developer or AI session can continue integration without relying on prior conversation history.

---

## 1. Backend Overview

- **Stack:** Java 21, Spring Boot 3.3.2, Spring Security, JWT (`jjwt` 0.12.6), Spring Data JPA (MySQL 8), Redis 7, Springdoc OpenAPI (Swagger).
- **Base URL (local / Docker Compose):** `http://localhost:8080`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`
- **CORS:** Configured via `app.cors.allowed-origin` (env var `CORS_ORIGIN`), defaulting to `http://localhost:3000`.
  - Allowed methods: `GET`, `POST`, `PUT`, `DELETE`, `OPTIONS`
  - Allowed headers: `Authorization`, `Content-Type`
  - Credentials: `true`
  - *Note:* Vite is configured to run on port `3000` so it matches the backend's default CORS origin out of the box.
- **Currency:** Indian Rupee (`₹` / INR), inferred from backend error messages (`"Current balance: ₹..."`). All monetary values use `BigDecimal` with scale `2`.

---

## 2. Authentication & Security

- **Stateless JWT Auth** (`SessionCreationPolicy.STATELESS`).
- **Public endpoints:**
  - `/api/auth/**`
  - `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`
- **Protected endpoints:** Every other endpoint requires:
  ```http
  Authorization: Bearer <jwt_token>
  ```
- **Token details (`JwtUtil`):**
  - Subject (`sub`): authenticated user's `email`
  - Expiration: `86400000` ms (**24 hours**)
  - Signing: HMAC-SHA using Base64-decoded `app.jwt.secret` (`JWT_SECRET`)
- **Identity resolution:** Controllers always derive the acting user from `SecurityContextHolder.getContext().getAuthentication().getName()` (email). Never send `senderId` or `userId` from the frontend.
- **Login rate limiting (`RateLimitingService` + Redis):**
  - Key: `login_attempts:<email>`
  - Max failed attempts: `5` per `60` seconds (configurable via `app.rate-limit.login.*`)
  - Exceeding the limit returns `429 Too Many Requests` with remaining TTL in the message.
  - Successful login resets the counter.

---

## 3. API Contracts

### 3.1 Auth (`/api/auth`)

#### Register User
- **Endpoint:** `POST /api/auth/register` (Public)
- **Request Body (`RegisterRequestDto`):**
  ```json
  {
    "fullName": "Alice Sharma",
    "email": "alice@example.com",
    "password": "password123"
  }
  ```
  - Validation: `fullName` (`@NotBlank`), `email` (`@NotBlank`, `@Email`), `password` (`@NotBlank`, `@Size(min = 6)`)
- **Success Response (`201 Created` — `AuthResponseDto`):**
  ```json
  {
    "message": "User registered successfully",
    "email": "alice@example.com",
    "token": null
  }
  ```
  - **Important:** Registration automatically creates a wallet with `0.00` balance, but does **not** issue a JWT (`token` is `null`). The user must be directed to log in after registration.
- **Errors:**
  - `409 Conflict` — email already exists (`UserAlreadyExistsException`)
  - `400 Bad Request` — validation failed (`errors` map)

#### Login
- **Endpoint:** `POST /api/auth/login` (Public)
- **Request Body (`LoginRequestDto`):**
  ```json
  {
    "email": "alice@example.com",
    "password": "password123"
  }
  ```
  - Validation: `email` (`@NotBlank`, `@Email`), `password` (`@NotBlank`)
- **Success Response (`200 OK` — `AuthResponseDto`):**
  ```json
  {
    "message": "Login successful",
    "email": "alice@example.com",
    "token": "<jwt_token>"
  }
  ```
- **Errors:**
  - `401 Unauthorized` — `"Invalid email or password"`
  - `429 Too Many Requests` — `"Too many login attempts. Please try again in <n> seconds."`
  - `400 Bad Request` — validation failed

---

### 3.2 Wallet (`/api/wallet`) — Auth Required

#### Get Balance
- **Endpoint:** `GET /api/wallet/balance`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (`200 OK`):**
  ```json
  {
    "email": "alice@example.com",
    "balance": 12500.50
  }
  ```

#### Add Money
- **Endpoint:** `POST /api/wallet/add-money`
- **Headers:** `Authorization: Bearer <token>`
- **Request Body (`AddMoneyRequestDto`):**
  ```json
  {
    "amount": 500.00
  }
  ```
  - Validation: `amount` (`@NotNull`, `@DecimalMin("0.01")`)
- **Success Response (`200 OK`):**
  ```json
  {
    "message": "Money added successfully",
    "email": "alice@example.com",
    "newBalance": 13000.50
  }
  ```
- **Errors:**
  - `400 Bad Request` — invalid amount or validation failed

---

### 3.3 Transactions (`/api/transactions`) — Auth Required

#### Transfer Money
- **Endpoint:** `POST /api/transactions/transfer`
- **Headers:** `Authorization: Bearer <token>`
- **Request Body (`TransferRequestDto`):**
  ```json
  {
    "receiverEmail": "bob@example.com",
    "amount": 250.00,
    "referenceId": "123e4567-e89b-12d3-a456-426614174000"
  }
  ```
  - Validation: `receiverEmail` (`@NotBlank`, `@Email`), `amount` (`@NotNull`, `@DecimalMin("0.01")`), `referenceId` (`@NotBlank` — client-generated UUID via `crypto.randomUUID()`).
- **Idempotency Behavior:**
  - Backend checks Redis cache (`txn:<referenceId>`, 24h TTL) first, then MySQL (`transactions.reference_id` UNIQUE constraint).
  - Retrying a request with the same `referenceId` returns the original transaction instead of debiting twice.
  - **Frontend requirement:** Generate one UUID per transfer attempt when the user opens/confirms the transfer; reuse it on retry; regenerate after a completed transfer or when the user changes receiver/amount.
- **Success Response (`200 OK` — `TransactionResponseDto`):**
  ```json
  {
    "id": 12,
    "senderId": 1,
    "receiverId": 2,
    "amount": 250.00,
    "status": "SUCCESS",
    "referenceId": "123e4567-e89b-12d3-a456-426614174000",
    "timestamp": "2026-12-19T17:30:00.123456"
  }
  ```
- **Errors:**
  - `400 Bad Request` — insufficient balance (`InsufficientBalanceException`), self-transfer (`InvalidAmountException`), or validation failed
  - `500 Internal Server Error` — currently returned if `receiverEmail` does not exist (see Section 5)

#### Transaction History (Paginated)
- **Endpoint:** `GET /api/transactions/history?page=0&size=10`
- **Headers:** `Authorization: Bearer <token>`
- **Query Params:** `page` (default `0`), `size` (default `10`)
- **Success Response (`200 OK`):**
  ```json
  {
    "transactions": [
      {
        "id": 12,
        "senderId": 1,
        "receiverId": 2,
        "amount": 250.00,
        "status": "SUCCESS",
        "referenceId": "123e4567-e89b-12d3-a456-426614174000",
        "timestamp": "2026-12-19T17:30:00.123456"
      }
    ],
    "currentPage": 0,
    "totalItems": 1,
    "totalPages": 1
  }
  ```
  - Ordered by `timestamp` descending (newest first).
  - `status` enum values: `SUCCESS`, `FAILED`.

---

### 3.4 Test Endpoint (`/api/test`) — Auth Required
- `GET /api/test/secure` → `200 OK` `"You're authenticated!"`

---

## 4. Standard Error Response Formats

Handled by `GlobalExceptionHandler`:

- **General error (`401`, `400`, `409`, `429`, `500`):**
  ```json
  {
    "timestamp": "2026-12-19T17:30:00",
    "status": 400,
    "error": "Bad Request",
    "message": "Insufficient balance. Current balance: ₹100.00, attempted transfer: ₹250.00"
  }
  ```
- **Validation error (`400` from `@Valid`):**
  ```json
  {
    "timestamp": "2026-12-19T17:30:00",
    "status": 400,
    "error": "Validation Failed",
    "errors": {
      "email": "Please provide a valid email address",
      "amount": "Amount must be greater than 0"
    }
  }
  ```

---

## 5. Known Backend Caveats for Phase 2 Integration

Do **not** modify the backend in Phase 1. Keep these facts in mind during Phase 2:

1. **No user profile / `/me` endpoint:** The backend does not return `fullName` or numeric `userId` after login. Only `email` is available from `/api/auth/login` and `/api/wallet/balance`.
2. **Incoming vs. outgoing direction in history:** `TransactionResponseDto` contains `senderId` and `receiverId` (numeric IDs), not emails or names. Without a `userId` from the backend, Phase 2 will need either a small backend enhancement (adding `userId`/`senderEmail`/`receiverEmail` to responses) or an explicit decision on how to display direction accurately.
3. **Unknown receiver returns `500`:** `TransactionService.transfer()` throws `UsernameNotFoundException` when `receiverEmail` is not found, which is not explicitly handled in `GlobalExceptionHandler`, so it falls through to the generic `500` handler.
4. **Redis idempotency cache hit omits `timestamp`:** `TransactionService.mapFromCachedObject()` does not copy `timestamp`, so retried responses served from Redis may have `timestamp: null`.
5. **Registration does not return a JWT:** Users must be redirected to `/login` after registering.
6. **Add Money is supported (`POST /api/wallet/add-money`):** Currently optional in the UI scope; can be wired easily in Phase 2 if desired.

---

## 6. Docker & Local Run Reference

```bash
# Start full backend stack (App :8080, MySQL :3306, Redis :6379)
docker-compose up --build
```

Required environment variables (see `.env.example`): `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (Base64), optional `CORS_ORIGIN` (default `http://localhost:3000`).

---

## 7. Phase 1 Completed Work (Frontend UI Foundation)

- Initialized `frontend/` using **React 18 (JavaScript)**, **Vite 6**, **Tailwind CSS 3**, **React Router 6**, **Axios**, **Lucide React**, and **Context API**.
- Configured Vite dev server on port `3000` to match the backend's default `CORS_ORIGIN`.
- Applied an original **Navy / White / Emerald Green** fintech design system with tabular numerals, responsive desktop/mobile layouts, and reusable components.
- Built all required pages using clearly isolated temporary sample data (`frontend/src/data/mockData.js`):
  1. **Login** (`/login`) — email/password validation, split branding layout, link to Register.
  2. **Register** (`/register`) — fullName/email/password (min 6) validation, note prompting login after registration (since backend returns `token: null`).
  3. **Dashboard** (`/dashboard`) — sidebar navigation, user greeting, wallet balance hero card, Send Money button, summary cards, recent transactions, logout option.
  4. **Send Money** (`/send-money`) — recipient email input, INR amount input, client-generated `referenceId` UUID, transfer confirmation step, success and error feedback areas.
  5. **Transaction History** (`/transactions`) — Incoming/Outgoing/All filter tabs, responsive table/card list showing counterparty, amount, date, status badge, and copyable reference ID.
- Verified production bundle builds cleanly (`npm run build`).
- Backend files were **not** modified.

---

## 8. Frontend Structure

```text
frontend/
├── .env.example
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── api/
    │   └── apiClient.js             # Axios instance (baseURL + Bearer token interceptor)
    ├── components/
    │   ├── BalanceCard.jsx
    │   ├── TransactionItem.jsx
    │   ├── TransactionTable.jsx
    │   ├── layout/
    │   │   ├── AppLayout.jsx        # Desktop sidebar + mobile drawer header
    │   │   ├── AuthLayout.jsx       # Split branding & auth card layout
    │   │   └── Sidebar.jsx
    │   └── ui/
    │       ├── Alert.jsx
    │       ├── Badge.jsx
    │       ├── Button.jsx
    │       ├── Card.jsx
    │       └── Input.jsx
    ├── context/
    │   └── AuthContext.jsx          # Session, wallet balance, transactions (Phase 1 preview)
    ├── data/
    │   └── mockData.js              # Temporary sample data (remove in Phase 2)
    ├── pages/
    │   ├── DashboardPage.jsx
    │   ├── LoginPage.jsx
    │   ├── RegisterPage.jsx
    │   ├── SendMoneyPage.jsx
    │   └── TransactionsPage.jsx
    ├── utils/
    │   └── formatters.js            # INR currency, date/time, short reference, UUID generator
    ├── App.jsx
    ├── index.css
    └── main.jsx
```

---

## 9. Phase 2 Completed Work (Full API Integration)

- **Centralized Axios & API Services:**
  - [apiClient.js](file:///d:/SpringBoot%20Projects/paydost/frontend/src/api/apiClient.js): Configured `VITE_API_BASE_URL` (default `http://localhost:8080`), automatic `Authorization: Bearer <token>` header injection, global `401`/`403` session-expiry handler, and `extractApiError()` error normalization (including uncertain network/timeout detection).
  - Created simple service modules: `authService.js`, `walletService.js`, and `transactionService.js`.
- **Authentication & Routing:**
  - Wired `AuthContext.jsx` to `POST /api/auth/login`, `POST /api/auth/register`, and `GET /api/wallet/balance` (session restoration on reload + expired session handling).
  - Added `ProtectedRoute.jsx` to guard `/dashboard`, `/send-money`, and `/transactions`.
  - Handled `401` invalid credentials and `429` Redis rate-limiting errors on `LoginPage.jsx`, and `409` duplicate email / `400` validation errors on `RegisterPage.jsx`.
- **Dashboard, Send Money & Transaction History:**
  - Removed `frontend/src/data/mockData.js` completely.
  - Wired `DashboardPage.jsx` to real wallet balance (`GET /api/wallet/balance`) and recent transactions (`GET /api/transactions/history?page=0&size=5`).
  - Wired `SendMoneyPage.jsx` to `POST /api/transactions/transfer` with client-generated UUID `referenceId`, duplicate submission prevention (`isSubmitting`), no automatic retries on uncertain network errors, and automatic balance refresh on confirmed success.
  - Wired `TransactionsPage.jsx` to `GET /api/transactions/history?page=0&size=10` with pagination controls, incoming/outgoing direction, sender/recipient email, status, and copyable reference IDs.
- **Minimal Backend Integration Adjustments (No Schema Changes):**
  - `WalletController.java` / `WalletService.java`: Added `userId` and `fullName` to `GET /api/wallet/balance` response so the UI can greet the user and identify incoming vs. outgoing transactions.
  - `TransactionResponseDto.java` / `TransactionService.java`: Added `senderEmail` and `receiverEmail` to transaction responses, and mapped `timestamp` on Redis idempotency cache hits.
  - `GlobalExceptionHandler.java`: Added `@ExceptionHandler(UsernameNotFoundException.class)` returning `404 Not Found` instead of `500` when a transfer recipient does not exist.
  - `JwtAuthFilter.java`: Caught `JwtException | IllegalArgumentException` so expired or malformed JWTs cleanly clear the security context and return `401`/`403` instead of `500`.
  - `RateLimitingService.java` & `TransactionService.java`: Added graceful `try/catch` fallback when Redis is unavailable locally (preserving full Redis rate limiting and caching when Redis is running).

---

## 10. Remaining Notes / Optional Enhancements

- **Optional Add Money UI:** `POST /api/wallet/add-money` is implemented in `walletService.js` and verified on the backend, but no UI modal/page was added to keep Phase 2 focused on existing pages.
- **Backend Redis in Local Dev:** When running outside Docker Compose without a local Redis server on port `6379`, login rate limiting and Redis idempotency caching log a warning and fall back to MySQL (`reference_id` UNIQUE constraint still enforces idempotency). Run via `docker-compose up --build` for full Redis + MySQL support.
- **Pre-existing Duplicate Main Class:** The repository contains both `com.example.paydost.PayDostApplication` and `com.vansh.paydost.PaydostApplication`, so `mvnw.cmd spring-boot:run` requires `-Dspring-boot.run.main-class=com.example.paydost.PayDostApplication`.

