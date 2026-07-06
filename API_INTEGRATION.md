# Astra-Service Card Terminal Integration Guide

> **SECURITY WARNING: This document contains NO credentials.**  
> All terminal keys, certificates, and secrets must be retrieved from the configured secrets manager or injected via environment variables at runtime. Never hard-code secrets in source code, documentation, or version control. For credential handling procedures, see [`SECURITY.md`](./SECURITY.md) (create from project security policy if absent).

---

## 1. Overview

### 1.1 Integration Identity

| Attribute | Value |
| --- | --- |
| **Integration Name** | Verifone / Transbank Serial POS Terminal |
| **SDK** | `transbank-pos-sdk` (Node.js) |
| **Protocol** | Serial RS232 / USB-CDC with proprietary POS protocol |
| **Authentication** | Terminal key injection via `loadKeys()` (no REST API credentials) |
| **Idempotency** | Astra-generated idempotency key + 6-digit terminal ticket |
| **Settlement** | Handled by the terminal / acquirer; Astra stores payment references for reconciliation |

### 1.2 Supported Operations

| Operation | SDK Method | Astra-Service Use Case |
| --- | --- | --- |
| Sale | `pos.sale(amount, ticket, false)` | Card-present purchase from `POST /api/payments/card/sale` |
| Refund | `pos.refund(operationNumber)` | Rollback after order persistence failure |
| Load terminal keys | `pos.loadKeys()` | Required before first sale on some terminals |
| Status check | `pos.isConnected()` | `GET /api/payments/card/status` |

### 1.3 Rate Limits and Throttling

| Scope | Limit | Behavior |
| --- | --- | --- |
| Serial sale concurrency | 1 in flight | Astra-Service queues all sales through a terminal lock (`saleQueue`). |
| Refunds | Terminal/acquirer controlled | No client-side burst; retries only on transport errors. |
| Key load | Once per connect (optional) | Controlled by `VERIFONE_POS_LOAD_KEYS_ON_CONNECT`. |
| Mock driver | Unlimited | For development and CI only. |

---

## 2. Environment & Endpoint Reference

### 2.1 Internal Astra-Service Endpoints

These are the Astra-Service HTTP endpoints that expose the terminal integration to the kiosk UI.

#### Create Card Sale

```http
POST /api/payments/card/sale
Host: kiosk.astra-service.local
Content-Type: application/json
Idempotency-Key: {optional_client_uuid}

{
  "userId": "usr_1720176000000_a1b2c3",
  "cart": {
    "items": [
      { "productId": "prod_1", "quantity": 2, "unitPrice": 6.25 }
    ],
    "discounts": [],
    "subtotal": 12.50,
    "tax": 0.00,
    "total": 12.50
  }
}
```

**Response `200 OK`:**

```json
{
  "id": "order_1720176000000_a1b2c3",
  "userId": "card-terminal",
  "items": [...],
  "subtotal": 12.50,
  "discounts": [],
  "tax": 0.00,
  "total": 12.50,
  "paymentMethod": "card",
  "paymentReference": {
    "provider": "transbank-pos",
    "status": "approved",
    "transactionId": "123456",
    "operationNumber": "123456",
    "ticket": "784291",
    "authorizationCode": "AB1234",
    "responseCode": 0,
    "responseMessage": "Approved",
    "terminalId": "TERM-001",
    "commerceCode": "COM-001",
    "amount": 1250,
    "last4": "4242",
    "cardBrand": "visa",
    "cardType": "credit",
    "accountingDate": "2026-07-05",
    "processedAt": "2026-07-05T14:32:17.000Z"
  },
  "status": "pending",
  "orderNumber": "ORD-20260705-0001",
  "idempotencyKey": "checkout_a1b2c3d4e5f6",
  "createdAt": "2026-07-05T14:32:17.000Z"
}
```

#### Get Terminal Status

```http
GET /api/payments/card/status
Host: kiosk.astra-service.local
```

**Response `200 OK`:**

```json
{
  "available": true,
  "driver": "transbank-pos",
  "connected": true,
  "port": "/dev/ttyUSB0"
}
```

### 2.2 SDK Method Reference

The integration is implemented in `frontend/server/utils/paymentTerminal.ts`.

#### `pos.sale(amount, ticket, intermediateMessages?)`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `amount` | integer | Yes | Terminal amount (e.g., `1250` for $12.50 when multiplier is 100). |
| `ticket` | string | Yes | 6-digit numeric ticket displayed to the customer. |
| `intermediateMessages` | boolean | No | Whether to request intermediate messages from terminal. |

**Response shape (driver-dependent):**

```json
{
  "successful": true,
  "responseCode": 0,
  "responseMessage": "Aprobado",
  "commerceCode": "550062700310",
  "terminalId": "VX520-001",
  "ticket": "784291",
  "authorizationCode": "AB1234",
  "amount": 1250,
  "last4Digits": "4242",
  "operationNumber": "123456",
  "cardType": "CR",
  "cardBrand": "VISA",
  "accountingDate": "0705"
}
```

#### `pos.refund(operationNumber)`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `operationNumber` | string | Yes | Operation number returned by the original sale. |

#### `pos.loadKeys()`

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| none | — | — | Loads encryption keys into the terminal. Required on some models before sales. |

### 2.3 HTTP Status Codes and Error Response Format

Astra-Service endpoints return standard H3/Nitro error envelopes:

```json
{
  "statusCode": 402,
  "statusMessage": "Card payment was not approved",
  "data": {
    "code": "CARD_PAYMENT_DECLINED",
    "responseCode": 1,
    "responseMessage": "Declined"
  }
}
```

| Status | Meaning | Retryable | Example `code` |
| --- | --- | --- | --- |
| `200` | Success | N/A | — |
| `400` | Bad request | No | `RAW_CARD_DATA_REJECTED`, `INVALID_REQUEST` |
| `402` | Payment declined | No | `CARD_PAYMENT_DECLINED` |
| `429` | Idempotency replay | No | replayed order returned |
| `500` | Internal error | Maybe | `CARD_TERMINAL_UNAVAILABLE` |
| `503` | Terminal unavailable | Yes (transport) | `CARD_TERMINAL_DISABLED`, `CARD_TERMINAL_UNAVAILABLE` |

---

## 3. Authentication & Security

### 3.1 Credential Management Policy

> **MANDATE:** This integration does **not** use REST API credentials. Sensitive material consists of terminal injection keys and any acquirer configuration stored on the terminal itself. Those secrets must **NEVER** be stored in source code, documentation, environment files checked into version control, or CI logs.

Astra-Service rejects any raw card data sent to the kiosk API. The `assertNoSensitiveCardData()` helper scans request bodies for keys such as `pan`, `track1`, `track2`, `cvv`, `pin`, `emv`, etc., and returns `400 RAW_CARD_DATA_REJECTED` if found.

| Secret | Storage | Environment Variable |
| --- | --- | --- |
| Terminal injection keys | Terminal / acquirer portal | N/A (loaded via `loadKeys()`) |
| Mock approval code | Secrets manager or env | `VERIFONE_POS_MOCK_APPROVAL_CODE` |
| mTLS (only if cloud API added later) | Vault / files | `VERIFONE_MTLS_CERT_PATH`, `VERIFONE_MTLS_KEY_PATH` |

The application loads configuration through `useRuntimeConfig()` and the unified hardware config in `frontend/server/utils/hardwareConfig.ts`.

### 3.2 No OAuth Flow

This integration is local-serial; there is no OAuth token. The terminal is authenticated by:

1. Physical possession of the terminal.
2. Terminal key injection performed by the acquirer or via `pos.loadKeys()`.
3. Correct serial port and baud rate configuration.

If a cloud Verifone/Adyen/Stripe API is added later, an OAuth 2.0 client-credentials flow must be implemented in a separate `payment-orchestrator` module.

### 3.3 Required Headers

Every request to Astra-Service endpoints should include:

| Header | Value | Purpose |
| --- | --- | --- |
| `Content-Type` | `application/json` | Request body media type |
| `Idempotency-Key` | UUID v4 (optional) | Client-supplied nonce; hashed into Astra's idempotency key |

### 3.4 IP Allowlisting

Not applicable to the serial integration. If a cloud payment API is added later, provider egress IPs must be allowlisted on the Astra-Service webhook receiver, and Astra-Service egress IPs must be registered with the provider.

### 3.5 Request Signing Methodology

Not applicable to the serial integration. Webhook signature verification would be required only if a cloud payment provider is integrated later.

---

## 4. Integration Architecture

### 4.1 Component Interaction

```mermaid
flowchart LR
    subgraph Astra["Astra-Service"]
        UI[Checkout UI]
        SALE[POST /api/payments/card/sale]
        STATUS[GET /api/payments/card/status]
        PT[frontend/server/utils/paymentTerminal.ts]
        HC[frontend/server/utils/hardwareConfig.ts]
        OD[frontend/server/utils/orderData.ts]
        IDEM[frontend/server/utils/idempotency.ts]
    end
    subgraph Terminal["Local Hardware"]
        POS[Verifone / Transbank terminal]
    end
    UI -->|cart + userId| SALE
    SALE -->|build ticket| PT
    PT -->|serial command| POS
    POS -->|sale response| PT
    PT -->|PaymentReference| OD
    OD -->|Order| SALE
    SALE -->|Order| UI
    UI -->|poll| STATUS
    STATUS --> PT
    PT --> HC
```

### 4.2 Component Responsibilities

| Component | Location | Responsibility |
| --- | --- | --- |
| Card sale endpoint | `frontend/server/api/payments/card/sale.post.ts` | Validates cart, generates ticket, runs terminal sale, persists order, rolls back on failure. |
| Status endpoint | `frontend/server/api/payments/card/status.get.ts` | Returns terminal availability and connection state. |
| `paymentTerminal` | `frontend/server/utils/paymentTerminal.ts` | Terminal configuration, sale queue, SDK adapter, response sanitization, refund helper. |
| `hardwareConfig` | `frontend/server/utils/hardwareConfig.ts` | Unified retry/backoff and driver configuration. |
| `orderData` | `frontend/server/utils/orderData.ts` | Atomic order persistence; rollback coordination. |
| `idempotency` | `frontend/server/utils/idempotency.ts` | Key generation and replay protection. |

### 4.3 Standard Payment Flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer/Kiosk
    participant API as POST /api/payments/card/sale
    participant ID as idempotency
    participant PT as paymentTerminal
    participant POS as Terminal
    participant O as orderData

    C->>API: cart + userId
    API->>ID: generate idempotency key
    ID-->>API: key
    API->>API: build 6-digit ticket
    API->>PT: runPaymentTerminalSale(total, ticket)
    PT->>PT: acquire terminal lock
    PT->>POS: sale(amount, ticket)
    POS-->>PT: raw sale response
    PT->>PT: sanitizeTerminalSaleResponse
    PT-->>API: PaymentReference
    API->>O: createStoredOrder(idempotencyKey, paymentReference)
    O-->>API: Order
    API-->>C: 200 + Order
```

### 4.4 Refund / Rollback Flow

```mermaid
sequenceDiagram
    autonumber
    participant SALE as POST /api/payments/card/sale
    participant PT as paymentTerminal
    participant POS as Terminal
    participant O as orderData

    SALE->>PT: runPaymentTerminalSale
    PT->>POS: sale
    POS-->>PT: approved
    PT-->>SALE: PaymentReference
    SALE->>O: createStoredOrder
    O-->>SALE: Error (disk full, lock)
    SALE->>PT: refundPaymentReference
    PT->>POS: refund(operationNumber)
    alt refund succeeded
        POS-->>PT: successful
        PT-->>SALE: true
        SALE-->>Client: 503 + rollback note
    else refund failed
        POS-->>PT: failed
        PT-->>SALE: false
        SALE->>SALE: log fatal; alert on-call
        SALE-->>Client: 500 + escalation id
    end
```

### 4.5 Error Recovery Flow

```mermaid
sequenceDiagram
    autonumber
    participant PT as paymentTerminal
    participant POS as Terminal

    PT->>POS: sale
    POS-->>PT: transport error / timeout
    PT->>PT: withRetry (max 3, exponential backoff)
    PT->>POS: sale retry
    alt success
        POS-->>PT: approved
    else persistent failure
        POS-->>PT: error
        PT->>PT: drop connection (transbankPos = null)
        PT-->>Client: 503 CARD_TERMINAL_UNAVAILABLE
    end
```

### 4.6 Retry Logic

The orchestrator uses the existing `withRetry` utility from `frontend/server/utils/hardwareConfig.ts`:

```ts
await withRetry(
  () => pos.sale(amount, ticket, false),
  config.retry,
  'POS',
  (error) => !('statusCode' in error),
);
```

Default retry configuration:

| Parameter | Value |
| --- | --- |
| `maxAttempts` | 3 |
| `baseDelayMs` | 500 |
| `maxDelayMs` | 10,000 |

---

## 5. Data Mapping

### 5.1 Entity Mapping

| Astra-Service Entity | Terminal / SDK Entity | Notes |
| --- | --- | --- |
| `Order` | Terminal `ticket` + `operationNumber` | Order is the internal purchase record. |
| `Cart.total` | Terminal `amount` (integer) | Multiplied by `VERIFONE_POS_AMOUNT_MULTIPLIER` (default 100). |
| `PaymentReference` | Sanitized SDK sale response | Stored in `order.paymentReference`. |
| `ticket` | 6-digit numeric string | Generated from SHA-256 of the idempotency key. |

### 5.2 Field-by-Field Mapping: SDK Response → PaymentReference

| SDK Field | Astra `PaymentReference` | Transformation |
| --- | --- | --- |
| `successful` / `responseCode === 0` | `status` | `'approved'` if true/`0`, else `'declined'`. |
| `operationNumber` | `transactionId` / `operationNumber` | `transactionId` falls back to `ticket` or `terminal-${Date.now()}`. |
| `ticket` | `ticket` | Alphanumeric, max 12 chars. |
| `authorizationCode` | `authorizationCode` | Max 24 chars. |
| `terminalId` | `terminalId` | Max 32 chars. |
| `commerceCode` | `commerceCode` | Max 32 chars. |
| `amount` | `amount` | Integer (cents or terminal units). |
| `last4Digits` | `last4` | Last 4 digits, validated length 4. |
| `cardBrand` | `cardBrand` | Max 32 chars. |
| `cardType` | `cardType` | Max 32 chars. |
| `accountingDate` | `accountingDate` | Max 16 chars. |
| n/a | `processedAt` | Set to `new Date().toISOString()` at sanitize time. |

### 5.3 Amount Transformation

Astra-Service stores totals as decimal numbers (e.g., `12.50`). The terminal expects integer units (e.g., `1250` when multiplier is `100`).

```ts
function toTerminalAmount(total: number, amountMultiplier: number): number {
  if (!Number.isFinite(total) || total <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Payment amount must be greater than zero' });
  }
  const amount = Math.round(total * amountMultiplier);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_POS_AMOUNT) {
    throw createError({ statusCode: 400, statusMessage: 'Payment amount is outside terminal limits' });
  }
  return amount;
}
```

`MAX_POS_AMOUNT` is `999_999_999` terminal units.

---

## 6. Error Handling & Retry Strategy

### 6.1 Terminal Response Code Reference

The SDK returns numeric `responseCode` values. Code `0` means approved. Other codes are driver/acquirer specific. Astra-Service maps them as follows:

| Response Code | Meaning | Astra Internal Type |
| --- | --- | --- |
| `0` | Approved | — |
| `1` | Generic decline | `CARD_PAYMENT_DECLINED` |
| `2`–`99` | Acquirer-specific decline | `CARD_PAYMENT_DECLINED` |
| transport error | Serial disconnect / timeout | `CARD_TERMINAL_UNAVAILABLE` |

### 6.2 Retryable vs Non-Retryable Errors

| Category | Retry? | Examples | Action |
| --- | --- | --- | --- |
| Terminal decline | No | `responseCode !== 0` | Return 402 to client immediately. |
| Raw card data | No | `RAW_CARD_DATA_REJECTED` | Return 400; log security event. |
| Transport error | Yes | `ECONNRESET`, timeout, `503` | Retry up to 3 attempts; drop connection on final failure. |
| Idempotency replay | No | Replayed order | Return existing order. |

### 6.3 Exponential Backoff Parameters

```ts
const retryConfig = {
  maxAttempts: 3,
  baseDelayMs: 500,
  maxDelayMs: 10_000,
};

function computeDelay(attempt: number): number {
  return Math.min(retryConfig.baseDelayMs * Math.pow(2, attempt - 1), retryConfig.maxDelayMs);
}
```

| Attempt | Delay |
| --- | --- |
| 1 | 500 ms |
| 2 | 1,000 ms |
| 3 | 2,000 ms |

### 6.4 Idempotency Key Strategy

Idempotency keys are generated using `frontend/server/utils/idempotency.ts`:

```ts
const idempotencyKey = getRequestIdempotencyKey(
  event,
  userId,
  normalizedCart.total,
  'card-checkout',
);
```

The key is a SHA-256 hash scoped to:

- `userId` (or `card-terminal` guest ID)
- Cart total truncated to 2 decimals
- Client-supplied `Idempotency-Key` header or request time window

**Collision handling:**

1. `createStoredOrder` is checked via `getStoredOrderByIdempotencyKey` before sale.
2. If a replayed order exists, it is returned immediately with `200`.
3. The terminal ticket is derived from the idempotency key, so replays produce the same ticket if the same key is reused within the time window.

---

## 7. Testing & Validation

### 7.1 Local Development Setup

Use the mock driver for development and CI:

```bash
# frontend/.env.local
VERIFONE_POS_ENABLED=true
VERIFONE_POS_DRIVER=mock
VERIFONE_POS_MODE=integrado
VERIFONE_POS_AUTOCONNECT=false
VERIFONE_POS_TIMEOUT_MS=45000
VERIFONE_POS_AMOUNT_MULTIPLIER=100
VERIFONE_POS_MOCK_APPROVE=true
VERIFONE_POS_MOCK_APPROVAL_CODE=MOCK00
```

Start the kiosk:

```bash
cd frontend && pnpm dev
```

Verify health and terminal status:

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/payments/card/status
```

### 7.2 Test Scenarios

| Scenario | Configuration | Expected Result |
| --- | --- | --- |
| Approved sale | `VERIFONE_POS_MOCK_APPROVE=true` | `status: approved`, `responseCode: 0` |
| Declined sale | `VERIFONE_POS_MOCK_APPROVE=false` | `402 CARD_PAYMENT_DECLINED` |
| Terminal disabled | `VERIFONE_POS_ENABLED=false` | `503 CARD_TERMINAL_DISABLED` |
| Raw card data | POST body contains `pan` field | `400 RAW_CARD_DATA_REJECTED` |
| Idempotency replay | Same `Idempotency-Key` within window | Existing order returned |

### 7.3 Running Tests

```bash
cd frontend
node --experimental-strip-types \
  --experimental-specifier-resolution=node \
  --test tests/paymentTerminal.test.mjs
```

If a test file does not exist, create one that exercises the mock driver and raw-card-data rejection.

### 7.4 Production Deployment Checklist

- [ ] Physical terminal installed and connected via serial/USB.
- [ ] Terminal keys injected or `VERIFONE_POS_LOAD_KEYS_ON_CONNECT=true` configured.
- [ ] Correct `VERIFONE_POS_PORT` or `VERIFONE_POS_AUTOCONNECT=true` set.
- [ ] `VERIFONE_POS_AMOUNT_MULTIPLIER` matches terminal currency configuration.
- [ ] No secrets in `.env` or code; mock driver disabled.
- [ ] Receipt printer configured if required.
- [ ] Rollback/refund smoke test completed.
- [ ] On-call runbook updated.

---

## 8. Monitoring & Observability

### 8.1 Key Metrics

| Metric | Type | Source | Alert Threshold |
| --- | --- | --- | --- |
| `pos_sale_latency_ms` | Histogram | `paymentTerminal.ts` | p99 > 45,000 ms (timeout) |
| `pos_sale_error_rate` | Ratio | `paymentTerminal.ts` | > 1% over 5 min |
| `pos_sale_success_rate` | Ratio | `paymentTerminal.ts` | < 99% over 5 min |
| `pos_terminal_disconnected` | Counter | `paymentTerminal.ts` | any value > 0 |
| `refund_rollback_failures` | Counter | `sale.post.ts` | any value > 0 (page) |

### 8.2 Log Correlation

Every sale logs:

```json
{
  "level": "error",
  "component": "card-checkout",
  "err": { ... },
  "ticket": "784291",
  "operationNumber": "123456",
  "refunded": true,
  "idempotencyKey": "checkout_a1b2c3d4e5f6"
}
```

Use the `ticket` and `operationNumber` to correlate with terminal receipts and acquirer reports.

---

## 9. Credential Configuration Reference

### 9.1 Required Environment Variables

This integration does **not** use REST API keys. The variables below configure the terminal driver.

```bash
# ---------------------------------------------------------------------------
# Verifone / Transbank Serial POS Terminal
# ---------------------------------------------------------------------------
VERIFONE_POS_ENABLED=false
VERIFONE_POS_DRIVER=disabled          # mock | transbank-pos | disabled
VERIFONE_POS_MODE=integrado           # integrado | autoservicio
VERIFONE_POS_PORT=                    # e.g., /dev/ttyUSB0 or COM3
VERIFONE_POS_BAUD_RATE=               # e.g., 115200
VERIFONE_POS_AUTOCONNECT=false
VERIFONE_POS_TIMEOUT_MS=45000
VERIFONE_POS_AMOUNT_MULTIPLIER=100
VERIFONE_POS_LOAD_KEYS_ON_CONNECT=false

# Mock-only (development / CI)
VERIFONE_POS_MOCK_APPROVE=true
VERIFONE_POS_MOCK_APPROVAL_CODE=MOCK00
```

### 9.2 Unified Hardware Environment Variables

The same settings can be supplied through the unified hardware config namespace:

```bash
KIOSK_HARDWARE_POS_ENABLED=true
KIOSK_HARDWARE_POS_DRIVER=transbank-pos
KIOSK_HARDWARE_POS_MODE=integrado
KIOSK_HARDWARE_POS_PORT=/dev/ttyUSB0
KIOSK_HARDWARE_POS_BAUD_RATE=115200
KIOSK_HARDWARE_POS_AUTOCONNECT=false
KIOSK_HARDWARE_POS_TIMEOUT_MS=45000
KIOSK_HARDWARE_POS_AMOUNT_MULTIPLIER=100
KIOSK_HARDWARE_POS_LOAD_KEYS_ON_CONNECT=false
KIOSK_HARDWARE_POS_MOCK_APPROVE=true
KIOSK_HARDWARE_POS_MOCK_APPROVAL_CODE=MOCK00
```

When any `KIOSK_HARDWARE_POS_*` variable is present, the unified config takes precedence over `VERIFONE_POS_*` values.

### 9.3 `.env.example` Snippet

```bash
# Copy to .env.local and decrypt with SOPS + age for local development.
# NEVER commit decrypted .env.local.

VERIFONE_POS_ENABLED=false
VERIFONE_POS_DRIVER=disabled
VERIFONE_POS_MODE=integrado
VERIFONE_POS_PORT=
VERIFONE_POS_BAUD_RATE=
VERIFONE_POS_AUTOCONNECT=false
VERIFONE_POS_TIMEOUT_MS=45000
VERIFONE_POS_AMOUNT_MULTIPLIER=100
VERIFONE_POS_LOAD_KEYS_ON_CONNECT=false
VERIFONE_POS_MOCK_APPROVE=true
VERIFONE_POS_MOCK_APPROVAL_CODE=***REDACTED***
```

---

## 10. Offline & Resilience Behavior

### 10.1 Connectivity Loss Behavior

When the terminal is disconnected or unresponsive:

1. `runPaymentTerminalSale` throws `503 CARD_TERMINAL_UNAVAILABLE`.
2. The terminal connection is dropped (`transbankPos = null`) so the next sale reconnects.
3. Card sales are blocked until the terminal is available again.

### 10.2 No Offline Token Support

The current serial integration does **not** support offline tokens. If the terminal cannot reach the acquirer, the sale is declined. A future cloud-API integration may add offline token replay via a `syncd` daemon.

### 10.3 Queue Depth Limits

Because offline tokens are not supported, the only queue is the in-process `saleQueue`, which serializes sales to a single terminal. There is no persistent queue.

---

## 11. Change Log & Versioning

### 11.1 Integration Version History

| Version | Date | Summary |
| --- | --- | --- |
| `1.0` | 2026-07-05 | Initial serial POS integration using `transbank-pos-sdk`. Mock driver, idempotency, and rollback support. |

### 11.2 Breaking Changes and Migration Paths

| Change | Effective Date | Migration |
| --- | --- | --- |
| Unified hardware config introduced | 2026-07-05 | Prefer `KIOSK_HARDWARE_POS_*` variables; legacy `VERIFONE_POS_*` still supported. |

---

## 12. Appendices

## 12. Andino Platform Integration

### 12.1 Overview

Astra-Service integrates with the **Andino** school management platform to fetch the product catalog and optionally proxy a prototype user for balance-based checkout demos.

| Attribute | Value |
| --- | --- |
| **API Name** | Andino App API |
| **Base URL** | `https://andinoapp.com` (configurable via `ANDINO_BASE_URL`) |
| **Protocol** | REST over HTTPS |
| **Media Type** | `application/json` |
| **Authentication** | Bearer token (`Authorization: Bearer {token}`) |
| **Mode** | Server-to-server only |

### 12.2 Supported Operations

| Operation | Astra Endpoint | Andino Path | Purpose |
| --- | --- | --- | --- |
| Fetch product catalog | `GET /api/products` | `GET /api/pos/products?page={n}` | Populate kiosk catalog. |
| Fetch prototype user | `POST /api/orders`, `GET /api/user/profile`, etc. | `GET /api/auth/user` | Resolve Andino prototype user balance/profile. |

### 12.3 Authentication

Andino uses a static Bearer token.

```http
GET /api/pos/products?page=1
Host: andinoapp.com
Authorization: Bearer {ANDINO_ACCESS_TOKEN}
Accept: application/json
```

> **Security note:** The token is read from `ANDINO_ACCESS_TOKEN` at runtime. It must be stored in the secrets manager and never committed to version control.

### 12.4 Credential Configuration Reference

| Secret | Vault Path | Environment Variable |
| --- | --- | --- |
| Andino access token | `astra/integrations/andino/access_token` | `ANDINO_ACCESS_TOKEN` |

```bash
# Required
ANDINO_BASE_URL=https://andinoapp.com
ANDINO_ACCESS_TOKEN=***REDACTED***
ANDINO_SCHOOL_ID=9

# Optional prototype user (demo / development only)
ANDINO_PROTOTYPE_USER_ID=***REDACTED***
ANDINO_PROTOTYPE_PIN=***REDACTED***
```

### 12.5 Data Mapping

#### Product Catalog

| Andino Field | Astra `Product` Field | Transformation |
| --- | --- | --- |
| `id` | `id` | Converted to string. |
| `name` | `name.{en,es,zh,fr}` | Same label in all locales. |
| `description` | `description.{en,es,zh,fr}` | Falls back to `name`. |
| `inventories[0].price` or `price` | `price` | Parsed as number. |
| `inventories[0].stock` or `stock` | `stock` | Parsed as integer, min 0. |
| `category.name` | `category` | Mapped to `beverages`, `desserts`, `snacks`, `hot-meals`, `cold-meals`. |
| `image` | `image` | Falls back to placeholder. |
| `status` + `inventories[0].status` | n/a | Product excluded unless both equal `1`. |

#### Prototype User

| Andino Field | Astra `User` Field | Transformation |
| --- | --- | --- |
| `id` | `id` | Converted to string. |
| `name` + `last_name` | `name` | Concatenated and trimmed. |
| `typeUser` | `grade` | Capitalized. |
| `avatar` | `photo` | Falls back to placeholder avatar. |
| `wallet.balance` | `balance` | Parsed as number. |

### 12.6 Error Handling

| Andino / Transport Error | Astra Behavior |
| --- | --- |
| Missing `ANDINO_BASE_URL` or `ANDINO_ACCESS_TOKEN` | `503 Andino service not configured` |
| HTTP error from Andino | `502 Andino request failed for {path}` |
| Andino unavailable in local product mode | Log warning, fall back to `mockProducts` |
| Andino unavailable in API product mode | `503 Product service unavailable` |

### 12.7 P2P Caching

The product catalog is wrapped by `getOrFetchWithSource` in `frontend/server/utils/p2pCache.ts`. When P2P is enabled, peers may share the cached catalog via `cache:need` / `cache:ready` messages, reducing load on Andino.

---

## 13. Appendices

### 13.1 Glossary

| Term | Definition |
| --- | --- |
| **Astra Order** | Internal purchase record persisted in `data/orders.json`. |
| **PaymentReference** | Sanitized result object returned by the terminal driver. |
| **Terminal ticket** | 6-digit numeric string shown to the customer and sent to the terminal. |
| **Operation number** | Terminal/acquirer trace number used for refunds and reconciliation. |
| **Integrado** | Attended POS mode (cashier present). |
| **Autoservicio** | Self-service kiosk mode. |
| **Load keys** | Terminal encryption key injection step. |

### 13.2 Related Documentation

| Document | Location | Purpose |
| --- | --- | --- |
| Internal API Reference | `frontend/docs/API.md` (if present) | Astra-Service REST endpoints. |
| Hardware Config | `frontend/server/utils/hardwareConfig.ts` | Retry/backoff and unified driver config. |
| Payment Terminal | `frontend/server/utils/paymentTerminal.ts` | Serial POS adapter implementation. |
| Order Persistence | `frontend/server/utils/orderData.ts` | Atomic order storage and rollback. |
| Idempotency | `frontend/server/utils/idempotency.ts` | Key generation and replay protection. |
| Andino Integration | `frontend/server/utils/andino.ts` | Andino product/user proxy. |
| Transbank POS SDK | `https://github.com/TransbankDevelopers/transbank-pos-sdk-node` | External SDK reference. |

### 13.3 Provider Support

| Channel | Contact |
| --- | --- |
| Transbank Developers | `https://www.transbankdevelopers.cl` |
| Verifone Support | Provided in terminal/acquirer welcome kit |
| Andino Support | Provided in school onboarding kit |

### 13.4 Internal Escalation Contacts

| Scenario | Contact | SLA |
| --- | --- | --- |
| Terminal hardware failure | `#kiosk-ops` / on-site technician | 1 hour |
| Refund/rollback failure | `#payments-on-call` + page duty | 15 min |
| Suspected fraud or breach | project security contact | Immediate |
| Andino catalog outage | `#kiosk-ops` | 1 hour |

---

*Document generated for Astra-Service engineering. Last updated: 2026-07-06.*
