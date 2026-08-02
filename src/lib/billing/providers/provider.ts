import "server-only";

import type { BillingProviderName, PaymentProvider } from "../types";
import { MockPaymentProvider } from "./mock";

/**
 * The one place that knows which concrete payment provider is active —
 * mirrors src/lib/ai/providers/provider.ts's shape exactly. Only "mock" is
 * implemented in this batch; Razorpay lands in a later, separately-approved
 * batch as a new case here (constructed only when RAZORPAY_KEY_ID/SECRET are
 * actually configured), never by widening this function's behavior for a
 * stray env var. Nothing outside this file ever imports a concrete provider
 * class directly.
 */
export function getPaymentProvider(preferred?: BillingProviderName): PaymentProvider {
  const name = preferred ?? inferProviderFromEnv();

  switch (name) {
    case "razorpay":
      // Implemented in a later batch — falls through to mock until then.
      break;
    case "mock":
      break;
  }

  return new MockPaymentProvider();
}

function inferProviderFromEnv(): BillingProviderName {
  return "mock";
}
