import { describe, expect, it } from "vitest";

import { getPaymentProvider } from "./provider";

// Provider abstraction: the factory is the only place that knows which
// concrete payment provider is active. Swapping providers must never
// require touching SubscriptionService, BillingService, or any UI.
describe("getPaymentProvider", () => {
  it("returns the mock provider by default — no real provider exists yet in this batch", () => {
    expect(getPaymentProvider().name).toBe("mock");
  });

  it("falls back to mock even when razorpay is explicitly requested, since it isn't implemented yet", () => {
    expect(getPaymentProvider("razorpay").name).toBe("mock");
  });

  it("returns a provider satisfying the full PaymentProvider contract", () => {
    const provider = getPaymentProvider();
    expect(typeof provider.createCustomer).toBe("function");
    expect(typeof provider.createOrder).toBe("function");
    expect(typeof provider.createSubscription).toBe("function");
    expect(typeof provider.cancelSubscription).toBe("function");
    expect(typeof provider.fetchSubscription).toBe("function");
    expect(typeof provider.verifyPaymentSignature).toBe("function");
    expect(typeof provider.verifyWebhookSignature).toBe("function");
    expect(typeof provider.processRefund).toBe("function");
  });
});
