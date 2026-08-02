import { describe, expect, it, beforeEach } from "vitest";

import { MockPaymentProvider } from "./mock";

describe("MockPaymentProvider", () => {
  let provider: MockPaymentProvider;

  beforeEach(() => {
    provider = new MockPaymentProvider();
  });

  it("creates a customer with a deterministic id, no network I/O", async () => {
    const result = await provider.createCustomer({ userId: "u1", email: "a@b.com", name: "A" });
    expect(result.providerCustomerId).toMatch(/^mock_cust_/);
  });

  it("echoes back the requested amount and currency on order creation — never invents a different amount", async () => {
    const result = await provider.createOrder({
      providerCustomerId: "mock_cust_1",
      amountInSmallestUnit: 49900,
      currency: "INR",
      receipt: "r1",
    });
    expect(result).toMatchObject({ amountInSmallestUnit: 49900, currency: "INR" });
    expect(result.providerOrderId).toMatch(/^mock_order_/);
  });

  it("creates a subscription and can fetch it back with matching id and active status", async () => {
    const { providerSubscriptionId, status } = await provider.createSubscription({
      providerCustomerId: "mock_cust_1",
      planCode: "pro-monthly",
    });
    expect(status).toBe("active");

    const snapshot = await provider.fetchSubscription(providerSubscriptionId);
    expect(snapshot.providerSubscriptionId).toBe(providerSubscriptionId);
    expect(snapshot.status).toBe("active");
    expect(snapshot.currentPeriodEnd.getTime()).toBeGreaterThan(snapshot.currentPeriodStart.getTime());
  });

  it("throws for a subscription id it never created — never fabricates state for an unknown id", async () => {
    await expect(provider.fetchSubscription("never-created")).rejects.toThrow();
  });

  it("marks a subscription cancelled rather than deleting its record", async () => {
    const { providerSubscriptionId } = await provider.createSubscription({
      providerCustomerId: "mock_cust_1",
      planCode: "pro-monthly",
    });

    await provider.cancelSubscription(providerSubscriptionId);

    const snapshot = await provider.fetchSubscription(providerSubscriptionId);
    expect(snapshot.status).toBe("cancelled");
  });

  it("verifies a payment signature only when it matches the deterministic mock format", () => {
    expect(provider.verifyPaymentSignature({ orderId: "o1", paymentId: "p1", signature: "mock_sig_o1_p1" })).toBe(true);
    expect(provider.verifyPaymentSignature({ orderId: "o1", paymentId: "p1", signature: "forged" })).toBe(false);
  });

  it("verifies a webhook signature only when it matches the body-derived mock format, rejecting a tampered body", () => {
    const body = '{"event":"payment.captured"}';
    let sum = 0;
    for (let i = 0; i < body.length; i += 1) sum = (sum + body.charCodeAt(i)) % 100000;
    const validSignature = `mock_webhook_sig_${sum}`;

    expect(provider.verifyWebhookSignature(body, validSignature)).toBe(true);
    expect(provider.verifyWebhookSignature(body, "forged-signature")).toBe(false);
    expect(provider.verifyWebhookSignature('{"event":"payment.failed"}', validSignature)).toBe(false);
  });

  it("processes a refund with a deterministic id", async () => {
    const result = await provider.processRefund({ providerPaymentId: "p1" });
    expect(result.providerRefundId).toMatch(/^mock_refund_/);
  });
});
