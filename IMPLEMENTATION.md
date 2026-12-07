# Amulya: editorial storefront and persistent commerce

## Current implementation

The existing Vinext/React application, generic D1 `records` model, R2 uploads, ChatGPT identity and role-based CMS are retained. Existing product records and source media are preserved. The basket remains device-local; every accepted order, its item/price snapshots, allocations, payment state and history are saved to D1.

- `app/editorial.tsx`: editorial hero, statement, native sticky storytelling, scroll-progress cover reveal, final CTA. Supplied catalog packaging files are reused without invented product prices or claims. These are visual assets; the actual catalog determines availability.
- `app/commerce-ui.tsx`: address collection, server quote, checkout, customer order details, evidence upload progress, CMS order management, encrypted-credential settings, provider tests and notification history.
- `app/commerce-server.ts`: totals in integer paise, product and shipping checks, earlier-expiry-first allocation, idempotent order creation, status transitions, private evidence access, payment review and COD collection.
- `app/notification-server.ts`: AES-GCM secret storage, Brevo and Meta Cloud API adapters, outbox claiming, bounded retries and provider-acceptance records.
- `app/pharmacy.tsx`, `app/customization.tsx`, `app/globals.css`: integration with existing CMS, search, basket and layout editing.
- `app/api/[[...path]]/route.ts`: authenticated commerce routing and protection against modifying commerce configuration through the old generic editor.
- `scripts/verify-pharmacy.mjs`: isolated SQLite/R2 adapter tests, not live orders or actual provider sends.

## Additive migrations

`0001_dapper_shard.sql`: idempotency claims, private evidence metadata, audit events, transactional guards, notification outbox, rate counters and encrypted secrets.

`0002_light_centennial.sql`: unique verified UPI transaction references, preventing reuse across two payments.

`0003_dazzling_dreaming_celestial.sql`: records, evidence, events and outbox indexes.

The original tables and data remain. Sites applies pending migrations during deployment. Purchase-time items are immutable snapshots in the existing order record rather than a second competing order model. D1 batches and compare-and-swap guards make reservation and state transitions atomic.

## CMS setup

1. Open `/#cms/payments` as Owner or Administrator.
2. The supplied UPI ID is the initial central configuration: `yespay.smessi10085605@yesbankltd`. Enter a payee name only if known, verify the receiving account yourself, confirm that verification and enable UPI. This site does not verify VPA ownership automatically.
3. Enable COD if the business supports it. COD stays unpaid until an administrator explicitly records the actual collected amount after delivery.
4. Configure active delivery zones under Shipping & delivery. Enter exact supported six-digit pincodes separated by spaces, commas or newlines. No all-India availability is assumed. Set charges and any free-delivery threshold.
5. Review and publish eligible products, set actual tax-inclusive selling prices and product-specific tax rates, and record valid unexpired inventory batches. Draft, unauthorized, restricted, expired or unavailable products cannot be ordered.
6. Prescription products require an approved customer prescription, selected product IDs, maximum quantities and a validity date. A prescription approval is consumed by one accepted order. It is checked again before shipment. Rejected/cancelled or expired prescriptions require a new review.
7. Use `/#cms/orders` for confirmation, processing, shipping/tracking, delivery, payment review and internal notes. Paid-order cancellation/refunds are not automated; reconcile the payment separately instead of falsely marking a refund.

Product classifications have not been bulk changed. A blanket OTC designation should not override product-specific prescription requirements.

## Secrets and integrations

`COMMERCE_ENCRYPTION_KEY`: a base64-encoded 32-byte AES key stored as a deployment secret, outside D1. It has been provisioned without exposing it in the CMS. Keep it stable; changing/removing it makes previously encrypted credentials unreadable. Use a controlled migration if rotation is required.

Optional deployment-level fallbacks: `BREVO_API_KEY`, `META_WHATSAPP_TOKEN`. CMS replace/remove applies to encrypted stored credentials; a deployment fallback remains until removed through Sites environment settings.

Brevo setup:
- Verify your sender/domain with Brevo, obtain an API key, save it in Payments & notifications, and enter the verified sender and administrator email.
- Test the saved connection; the live account response reports available plan/credit information rather than assuming a permanent free-plan allowance.
- A separate test-email action sends only to the signed-in administrator. Enable customer/admin notifications as desired.
- Endpoint: https://api.brevo.com/v3/smtp/email . Official documentation: https://developers.brevo.com/reference/send-transac-email .

WhatsApp setup:
- Use Meta's official Cloud API. Save the token, phone-number ID and currently supported Graph API version.
- Configure an approved utility template whose four body variables are order reference, order status, payment status and total, in that order; select its matching language.
- Enter the administrator number; enable administrator notifications and/or consenting customer notifications.
- Test the saved connection, then explicitly send a test message to the configured administrator.
- A normal WhatsApp support number does not enable automated messaging.

No provider credentials were supplied and no real email/WhatsApp message, transaction or bank verification has been tested.

## Order and notification behavior

Customer: sign in → basket → address/payment method → server quote → review → place order. The backend calculates prices and taxes, reserves inventory and stores the order atomically. A repeated checkout request returns the same order. The order is accessible only to its customer or permitted staff.

UPI: the amount/reference-specific `upi://pay` intent comes from the stored server total. The customer can open a compatible app or copy the VPA and amount, then upload PNG/JPEG/WebP payment evidence to private R2 storage. Uploading does not mark the payment paid. An administrator must check an actual bank/merchant transaction, enter the reference and explicitly approve it. Rejection records a reason and permits replacement evidence. A payment reference cannot be reused to approve another order.

COD: the order is stored unpaid. Confirmation, processing, shipping and delivery do not mark it paid. Actual collection is a separate administrator action.

Notifications: events are written to an outbox in the order transaction. Provider failures do not undo an order. Messages are claimed before sending. Superseded events are not sent; provider acceptance is distinguished from delivery. Timeouts/uncertain responses are not automatically resent. Inspect provider logs first. Transient retries have backoff and a maximum of five attempts. Drain runs during order activity and through the CMS “Process due messages” button. An unattended scheduled drain is not yet connected.

## Important remaining limitations

Automatic approval review rejected the requested external dependency installation twice, citing the earlier rollback request rather than the new attached instructions. No workaround installation was used.

Consequently:
- GSAP and Lenis are not installed. The deployed design uses native scrolling, CSS sticky scenes and lightweight requestAnimationFrame progress effects. It does not claim to have Lenis/GSAP motion.
- The QR-generation dependency is not installed. Dynamic UPI intents, copy actions and evidence workflows work, but QR generation and QR download remain unavailable. The UI explicitly explains this and offers the real UPI-link fallback.
- Payment methods start disabled until their settings are reviewed and enabled. Imported products still need accurate pharmacy classifications and stock.
- Guest checkout, automated bank verification, gateway webhooks and automatic refunds are not implemented.
- Notifications have real adapters but still require credentials, verified sender/template setup and actual provider testing.
- Browser interaction testing at desktop/tablet/mobile was unavailable in this environment. Responsive and reduced-motion layouts were implemented, but visual behavior is not browser-verified.

## Validation

TypeScript passes. The isolated integration suite covers authorization, CSRF, server-calculated totals, availability, persistence, idempotency, COD payment separation, private UPI evidence, administrator verification, encryption and notification failure isolation. No live financial transaction is represented by these tests.

Lint was run; the project is not lint-clean. Dynamic JSON typing (`no-explicit-any`), existing hook-pattern checks and image-element guidance remain. See the final task report for current check counts and deployment status.
