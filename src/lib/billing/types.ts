/**
 * Provider-agnostic billing contract. Every concrete provider (Razorpay,
 * eventually maybe another gateway; a deterministic mock for local dev and
 * tests today) implements the same PaymentProvider interface, so nothing
 * above the providers/ layer — the four services below, server actions, UI
 * — ever branches on which provider is active or imports Razorpay directly.
 *
 * Prisma models now exist (added alongside this file) — the four service
 * interfaces are still contracts only in this batch; concrete implementing
 * classes land once a real provider exists.
 */

import type { SubscriptionStatus, PaymentStatus, BillingInterval } from "@prisma/client";

export type { SubscriptionStatus, PaymentStatus, BillingInterval };

/**
 * Deliberately its own lowercase type, not the Prisma `SubscriptionProvider`
 * enum (RAZORPAY/MOCK) — same split as ChatRole ("user"|"assistant") vs the
 * Prisma ChatMessageRole (USER/ASSISTANT) in src/lib/ai/chatService.ts. The
 * provider layer stays decoupled from Prisma naming; DAL code maps between
 * the two explicitly, same as the chat module already does.
 */
export type BillingProviderName = "razorpay" | "mock";

/** What a checkout/plan-picker screen needs — never the full DB row. */
export interface PlanSummary {
  id: string;
  code: string;
  name: string;
  price: number;
  currency: string;
  billingInterval: BillingInterval;
  trialDays: number;
}

/** The provider's own view of a subscription, used to reconcile local state — never trusted blindly, always re-derived into a SubscriptionStatus by the caller. */
export interface ProviderSubscriptionSnapshot {
  providerSubscriptionId: string;
  status: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
}

export interface CreateCustomerParams {
  userId: string;
  email: string;
  name: string;
}

export interface CreateOrderParams {
  providerCustomerId: string;
  /** Smallest currency unit (paise for INR) — never a float, never client-supplied. */
  amountInSmallestUnit: number;
  currency: string;
  receipt: string;
}

export interface CreateSubscriptionParams {
  providerCustomerId: string;
  planCode: string;
  totalCount?: number;
}

export interface VerifyPaymentSignatureParams {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface ProcessRefundParams {
  providerPaymentId: string;
  /** Omit for a full refund. */
  amountInSmallestUnit?: number;
}

/**
 * The one place that knows how to talk to a real payment gateway. Amounts
 * in and out are always smallest-currency-unit integers; every method that
 * touches money takes IDs and pre-computed amounts, never "the amount the
 * caller says is right" — the only caller is BillingService, which computes
 * amounts from a server-side Plan lookup.
 */
export interface PaymentProvider {
  readonly name: BillingProviderName;

  createCustomer(params: CreateCustomerParams): Promise<{ providerCustomerId: string }>;
  createOrder(
    params: CreateOrderParams,
  ): Promise<{ providerOrderId: string; amountInSmallestUnit: number; currency: string }>;
  createSubscription(params: CreateSubscriptionParams): Promise<{ providerSubscriptionId: string; status: string }>;
  cancelSubscription(providerSubscriptionId: string): Promise<void>;
  fetchSubscription(providerSubscriptionId: string): Promise<ProviderSubscriptionSnapshot>;

  /** Must be checked server-side before any access is granted — never trust a client-reported "payment succeeded." */
  verifyPaymentSignature(params: VerifyPaymentSignatureParams): boolean;
  /** Must be checked before the raw webhook body is parsed for business data. */
  verifyWebhookSignature(rawBody: string, signature: string): boolean;

  processRefund(params: ProcessRefundParams): Promise<{ providerRefundId: string }>;
}

/** App-level shape a UI/entitlement check actually needs — not the full future Prisma row. */
export interface SubscriptionSummary {
  id: string;
  userId: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodEnd: Date;
  trialEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}

/**
 * Subscription lifecycle, provider-agnostic. `syncFromProviderSnapshot` is
 * how the webhook handler and entitlement checks both converge on the same
 * state instead of trusting only what the app wrote when checkout happened.
 */
export interface SubscriptionService {
  getActiveSubscription(userId: string): Promise<SubscriptionSummary | null>;
  startSubscription(userId: string, planId: string): Promise<SubscriptionSummary>;
  cancel(userId: string, options: { atPeriodEnd: boolean }): Promise<void>;
  resume(userId: string): Promise<void>;
  syncFromProviderSnapshot(subscriptionId: string, snapshot: ProviderSubscriptionSnapshot): Promise<void>;
}

/**
 * The checkout backend: looks up the real Plan server-side, computes the
 * amount, talks to the PaymentProvider, and only records a Payment /
 * activates access after `verifyPaymentSignature` succeeds.
 */
export interface BillingService {
  initiateCheckout(
    userId: string,
    planId: string,
    couponCode?: string,
  ): Promise<{ providerOrderId: string; amountInSmallestUnit: number; currency: string; providerKeyId: string }>;
  confirmPayment(userId: string, params: VerifyPaymentSignatureParams): Promise<void>;
}

export interface InvoiceSummary {
  id: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: string;
  issuedAt: Date;
  paidAt: Date | null;
  downloadUrl: string | null;
}

/** Ownership-checked the same way chatDal.ts checks chat-session ownership — never another user's invoice. */
export interface InvoiceService {
  listInvoices(userId: string): Promise<InvoiceSummary[]>;
  getInvoice(userId: string, invoiceId: string): Promise<InvoiceSummary | null>;
}

/**
 * Verifies the signature first, before any parsing of business data;
 * deduplicates by providerEventId; dispatches to SubscriptionService inside
 * a transaction. No route or BillingEvent model exists until a later batch
 * — this interface just fixes the contract now.
 */
export interface WebhookService {
  handleEvent(rawBody: string, signature: string): Promise<void>;
}
