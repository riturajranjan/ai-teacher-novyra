/**
 * Public surface of the provider-agnostic billing module. Anything outside
 * src/lib/billing should import from here rather than reaching into
 * providers/ directly — the same rule as src/lib/ai/index.ts.
 */

export type {
  BillingProviderName,
  SubscriptionStatus,
  PaymentStatus,
  BillingInterval,
  PlanSummary,
  ProviderSubscriptionSnapshot,
  SubscriptionSummary,
  InvoiceSummary,
  CreateCustomerParams,
  CreateOrderParams,
  CreateSubscriptionParams,
  VerifyPaymentSignatureParams,
  ProcessRefundParams,
  PaymentProvider,
  SubscriptionService,
  BillingService,
  InvoiceService,
  WebhookService,
} from "./types";

export { getPaymentProvider } from "./providers/provider";
