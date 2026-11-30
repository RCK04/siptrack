import { describe, expect, test } from "bun:test";
import { createApi } from "../app";
import { createHydrationRoutes } from "./hydration";

describe("hydration API", () => {
  test("protects every dashboard endpoint without touching the database", async () => {
    const app = createApi();
    const requests = [
      ["GET", "/api/dashboard?date=2026-11-01&timeZone=UTC"],
      ["PUT", "/api/goals/current"],
      ["POST", "/api/intakes"],
      ["DELETE", `/api/intakes/${crypto.randomUUID()}`],
    ] as const;

    for (const [method, path] of requests) {
      const response = await app.request(path, { method });
      expect(response.status).toBe(401);
      expect(response.headers.get("Cache-Control")).toContain("no-store");
    }
  });

  test("rejects invalid dates, time zones, request bodies and supplied account IDs", async () => {
    const app = createHydrationRoutes({
      authenticate: async () => "test_clerk_user",
      getStore: async () => {
        throw new Error("Invalid requests must not reach the store.");
      },
    });
    const validEntry = {
      id: crypto.randomUUID(),
      amountMl: 250,
      consumedAt: "2026-11-01T04:00:00.000Z",
    };

    for (const path of [
      "/dashboard?date=2026-02-29&timeZone=UTC",
      "/dashboard?date=0000-01-01&timeZone=UTC",
      "/dashboard?date=2026-11-01&timeZone=America/Unknown",
      "/dashboard?date=2026-11-01&timeZone=UTC&userId=another-user",
    ])
      expect((await app.request(path)).status).toBe(400);

    for (const body of [
      "{",
      JSON.stringify({ ...validEntry, amountMl: 0 }),
      JSON.stringify({ ...validEntry, userId: "another-user" }),
    ]) {
      expect(
        (await app.request("/intakes", { method: "POST", body })).status,
      ).toBe(400);
    }
    expect(
      (
        await app.request("/goals/current", {
          method: "PUT",
          body: JSON.stringify({ goalMl: 1.5, timeZone: "UTC" }),
        })
      ).status,
    ).toBe(400);
    expect(
      (await app.request("/intakes/bad-id", { method: "DELETE" })).status,
    ).toBe(400);
  });
});
