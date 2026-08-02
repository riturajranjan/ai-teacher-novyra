import { describe, it, expect, vi, beforeEach } from "vitest";

const userA = { id: "user-a" };

const getCurrentUser = vi.fn(async () => userA as typeof userA | null);
vi.mock("@/lib/dal", () => ({ getCurrentUser }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  aiRateLimitHit: {
    count: vi.fn(async (args: Args) => (void args, 0)),
    create: vi.fn(async (args: Args) => (void args, { id: "hit-1" })),
  },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { checkAndRecordRateLimit } = await import("./rateLimit");

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue(userA);
  prismaMock.aiRateLimitHit.count.mockResolvedValue(0);
  prismaMock.aiRateLimitHit.create.mockResolvedValue({ id: "hit-1" });
});

describe("checkAndRecordRateLimit", () => {
  it("denies the request when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await checkAndRecordRateLimit()).toEqual({ allowed: false });
    expect(prismaMock.aiRateLimitHit.create).not.toHaveBeenCalled();
  });

  it("allows and records a hit when the user is under the hourly cap", async () => {
    prismaMock.aiRateLimitHit.count.mockResolvedValue(29);

    expect(await checkAndRecordRateLimit()).toEqual({ allowed: true });
    expect(prismaMock.aiRateLimitHit.create).toHaveBeenCalledWith({ data: { userId: "user-a" } });
  });

  it("denies without recording a new hit once the user is at the hourly cap", async () => {
    prismaMock.aiRateLimitHit.count.mockResolvedValue(30);

    expect(await checkAndRecordRateLimit()).toEqual({ allowed: false });
    expect(prismaMock.aiRateLimitHit.create).not.toHaveBeenCalled();
  });

  it("scopes the count to the current user within a trailing one-hour window", async () => {
    await checkAndRecordRateLimit();

    const args = prismaMock.aiRateLimitHit.count.mock.calls[0][0];
    expect(args.where.userId).toBe("user-a");
    expect(args.where.createdAt.gte).toBeInstanceOf(Date);
    expect(Date.now() - args.where.createdAt.gte.getTime()).toBeCloseTo(60 * 60 * 1000, -2);
  });
});
