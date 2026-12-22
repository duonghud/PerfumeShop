# PerfumeShop post-defense integration status

## Scope and evidence

The React frontend is in `ShopNuocHoa`; the Spring Boot backend is in the sibling `ideaProjects\perfumeShop` repository. This report reflects the inspected source and the verification run recorded below. A green build or automated test does not imply that every requested module is complete.

## Module report

| Module | Files / API touched | Database impact | Test evidence | Status / remaining |
|---|---|---|---|---|
| Authentication and authorization | Backend `SecurityConfig`, `AuthController`, `JwtAuthenticationFilter`; `/auth/login`, registration and `/auth/personal` | Customer active flag is checked against the database on token use; no password is exposed in entity JSON | `SecurityConfigTest`, `AuthControllerTest`, `JwtAuthenticationFilterTest`, full backend suite | **PARTIAL** — role gates and token-account checks are covered; production deployment and real HTTP-client testing are not verified |
| Brand CRUD | Product detail still stores brand as a string | No Brand table/entity or migration | None | **NOT DONE** — requires a safe normalization/backfill plan to retain existing brand values |
| Product and perfume detail | Frontend product API/normalization and admin forms; backend perfume services/controllers and DTO behavior | Existing perfume/detail tables; no Brand relation added | Full backend suite and frontend product API tests | **PARTIAL** — no complete real-API browser workflow or Postman run |
| Customer management | `CustomerController`, `CustomerService`, customer API and admin customer pages; customer status endpoint | Additive `active`, `address`, `city` customer columns; deactivation is soft, not physical deletion | Customer service and security tests; full backend suite | **PARTIAL** — active-state management/profile paths are implemented, but no end-to-end admin workflow verification |
| Address management | Customer profile and checkout load/save default address and city | Address/city stored on customer; order keeps a delivery-address snapshot | Backend and frontend suites pass | **PARTIAL** — only one freeform default address and city; no normalized multiple-address/ward/district model |
| Admin create order and phone search | No admin order-creation or customer phone-search API/UI was added | None | None | **NOT DONE** |
| Quantity and inventory | Order service validates requested quantity and stock, locks products, and processes changes transactionally | Existing perfume quantity field | `OrderServicesTest` and full backend suite | **PARTIAL** — rules are covered by automated tests; simultaneous-request/concurrency testing was not run |
| Order and order details | `/orders/create`, customer order lookup, admin order list/detail | Existing order/order-detail tables; delivery address is snapshotted | MySQL-backed integration test creates an order and verifies admin list values | **PARTIAL** — no persistent idempotency key for duplicate POST retries; broad live API workflow remains unverified |
| Admin order approval | Admin order listing/status endpoints and frontend order management | Existing order status data | Order service tests and full backend suite | **PARTIAL** — automated transition coverage exists, but approval through the actual frontend/API was not exercised |
| Customer cancellation | Customer cancellation route/service checks ownership and valid state; stock restoration is guarded by transition | Existing order and inventory data | Order service tests and full backend suite | **PARTIAL** — no live multi-request duplicate-cancellation test |
| ERD and schema | Customer additive SQL migration at `src/main/resources/db/manual/20261214_add_customer_active.sql` | Adds nullable address/city and active flag | Backend tests connected to local MySQL; Hibernate schema update is configured | **BLOCKED** — a verified full ERD/schema export was not produced; manual migration was not separately exercised |
| Use cases and Figma comparison | Use-case and screen notes below | None | Documentation only | **PARTIAL** — use cases are descriptive; no Figma source was available for an implementation comparison |

## Verification results

| Check | Result |
|---|---|
| Targeted backend tests (`AuthControllerTest`, `JwtAuthenticationFilterTest`, `CustomerServiceTest`, `OrderServicesTest`, `SecurityConfigTest`) | **PASS** |
| Complete backend Maven suite | **PASS** — 60 tests, 0 failures, 0 errors, 0 skipped; suite connected to local MySQL 8.4.3 |
| Backend Maven package (`-DskipTests package`) | **PASS** |
| Frontend tests | **PASS** — 8 suites, 26 tests |
| Frontend production build | **PASS with warnings** — existing ESLint unused-variable/escape warnings and stale Browserslist data |
| Postman/manual HTTP workflow | **NOT RUN** |
| Concurrent inventory requests | **NOT RUN** |
| Figma comparison | **BLOCKED** — no Figma access/source supplied |

The full backend suite uses the configured local database (`perfume_Shop`) and Hibernate `ddl-auto=update`; database schema updates and test fixtures may therefore persist in that local database. No destructive database operation was run.

## Use case overview

### Guest

- Browse products and view product details.
- Register or log in.
- Protected cart, checkout and account routes require a customer session.

### Customer

- Register and log in.
- View and update profile information, including default address and city.
- Add products to the local cart and submit an order.
- View order history and request cancellation where the order state permits it.

### Admin

- Log in to the admin area.
- Manage perfume types, products, images, customer status, payment methods and orders through the implemented screens/APIs.
- Brand CRUD and admin-created orders/customer phone search remain unavailable.

## Detailed use case: place an order

- **Actor:** Authenticated customer.
- **Preconditions:** Cart contains one or more products; requested quantities are positive and in stock.
- **Main flow:** Customer reviews the cart, provides recipient/contact/address details, selects a payment method, and submits. The backend validates the customer, payment method and stock, calculates totals from persisted product prices, and writes the order and details transactionally while adjusting inventory.
- **Failure flow:** Invalid input, unavailable stock or a backend error prevents successful order creation; the UI must not treat a failed request as success.
- **Postcondition:** The order contains a delivery-address snapshot and inventory reflects the committed order.
- **Known gap:** No persistent idempotency key protects against duplicate order POST retries.

## Figma screen checklist (not compared against a supplied design)

Customer screens: home, product list/detail, login/register, cart, checkout, order history and profile.

Admin screens: dashboard, product/type management, customer management, order management, payment methods and admin profile. Brand management and admin order creation need implementation before these can be considered complete.

Shared states to verify against Figma: loading, error, empty and success states; form validation; disabled submit actions while saving; and confirmation before destructive actions.
