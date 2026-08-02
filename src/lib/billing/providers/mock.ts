import type {
  CreateCustomerParams,
  CreateOrderParams,
  CreateSubscriptionParams,
  PaymentProvider,
  ProcessRefundParams,
  ProviderSubscriptionSnapshot,
  VerifyPaymentSignatureParams,
} from "../types";

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}_${counter}`;
}

/** Cheap, deterministic checksum — not real cryptography. The mock's whole job is determinism for tests, not signature realism; that's RazorpayProvider's job. */
function checksum(value: string): string {
  let sum = 0;
  for (let i = 0; i < value.length; i += 1) sum = (sum + value.charCodeAt(i)) % 100000;
  return sum.toString();
}

/**
 * Deterministic, no-network provider — selected whenever no real provider
 * key is configured, so local dev and tests never require Razorpay
 * credentials. Keeps just enough in-memory state (a Map of created
 * subscriptions) to make createSubscription -> fetchSubscription ->
 * cancelSubscription behave consistently within a single process, the same
 * way MockAIProvider echoes back a deterministic reply.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock" as const;
  private readonly subscriptions = new Map<string, ProviderSubscriptionSnapshot>();

  async createCustomer(params: CreateCustomerParams): Promise<{ providerCustomerId: string }> {
    void params;
    return { providerCustomerId: nextId("mock_cust") };
  }

  async createOrder(
    params: CreateOrderParams,
  ): Promise<{ providerOrderId: string; amountInSmallestUnit: number; currency: string }> {
    return {
      providerOrderId: nextId("mock_order"),
      amountInSmallestUnit: params.amountInSmallestUnit,
      currency: params.currency,
    };
  }

  async createSubscription(
    params: CreateSubscriptionParams,
  ): Promise<{ providerSubscriptionId: string; status: string }> {
    void params;
    const providerSubscriptionId = nextId("mock_sub");
    const now = new Date();
    this.subscriptions.set(providerSubscriptionId, {
      providerSubscriptionId,
      status: "active",
      currentPeriodStart: now,
      currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
    });
    return { providerSubscriptionId, status: "active" };
  }

  async cancelSubscription(providerSubscriptionId: string): Promise<void> {
    const existing = this.subscriptions.get(providerSubscriptionId);
    if (existing) this.subscriptions.set(providerSubscriptionId, { ...existing, status: "cancelled" });
  }

  async fetchSubscription(providerSubscriptionId: string): Promise<ProviderSubscriptionSnapshot> {
    const existing = this.subscriptions.get(providerSubscriptionId);
    if (!existing) throw new Error(`Mock provider has no subscription ${providerSubscriptionId}`);
    return existing;
  }

  verifyPaymentSignature({ orderId, paymentId, signature }: VerifyPaymentSignatureParams): boolean {
    return signature === `mock_sig_${orderId}_${paymentId}`;
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    return signature === `mock_webhook_sig_${checksum(rawBody)}`;
  }

  async processRefund(params: ProcessRefundParams): Promise<{ providerRefundId: string }> {
    void params;
    return { providerRefundId: nextId("mock_refund") };
  }
}
