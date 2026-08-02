import { describe, expect, it } from "vitest";
import { SubscriptionStatus, PaymentStatus, BillingInterval } from "@prisma/client";

/**
 * Sanity check against enum drift: src/lib/billing/types.ts re-exports these
 * three enums directly from @prisma/client rather than hand-rolling separate
 * string unions, specifically so a schema rename can't silently diverge from
 * what PaymentProvider/SubscriptionService expect. This test pins the exact
 * value sets so a future schema edit that changes them fails loudly here
 * instead of silently at runtime somewhere in the billing flow.
 */
describe("billing enum values match the interface contracts", () => {
  it("SubscriptionStatus has exactly the six statuses SubscriptionService/entitlements rely on", () => {
    expect(Object.values(SubscriptionStatus).sort()).toEqual(
      ["ACTIVE", "CANCELLED", "EXPIRED", "PAST_DUE", "PAUSED", "TRIALING"].sort(),
    );
  });

  it("PaymentStatus has exactly the five statuses BillingService/webhook handling rely on", () => {
    expect(Object.values(PaymentStatus).sort()).toEqual(
      ["AUTHORIZED", "CAPTURED", "CREATED", "FAILED", "REFUNDED"].sort(),
    );
  });

  it("BillingInterval has exactly MONTHLY and YEARLY", () => {
    expect(Object.values(BillingInterval).sort()).toEqual(["MONTHLY", "YEARLY"]);
  });
});
