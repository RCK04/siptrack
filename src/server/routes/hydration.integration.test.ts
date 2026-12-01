import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { createHydrationStore } from "../db/hydration";
import * as schema from "../db/schema";
import { createHydrationRoutes } from "./hydration";

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("hydration API with PostgreSQL", () => {
  const clerkIds = [crypto.randomUUID(), crypto.randomUUID()];
  let connection: ReturnType<typeof postgres>;
  let db: ReturnType<typeof drizzle<typeof schema>>;
  let app: ReturnType<typeof createHydrationRoutes>;

  beforeAll(async () => {
    if (!testUrl) return;
    connection = postgres(testUrl);
    db = drizzle(connection, { schema });
    await migrate(db, { migrationsFolder: "src/server/db/drizzle" });
    const store = createHydrationStore(db);
    app = createHydrationRoutes({
      authenticate: async (request) => {
        const account = request.headers.get("Authorization");
        return account === "Bearer alice"
          ? clerkIds[0]!
          : account === "Bearer bob"
            ? clerkIds[1]!
            : null;
      },
      getStore: async () => store,
      now: () => new Date("2026-11-02T02:00:00.000Z"),
    });
  });

  afterAll(async () => {
    if (!connection) return;
    try {
      if (app)
        await db
          .delete(schema.users)
          .where(inArray(schema.users.clerkUserId, clerkIds));
    } finally {
      await connection.end();
    }
  });

  const send = (
    path: string,
    account = "alice",
    method = "GET",
    body?: unknown,
  ) =>
    app.request(path, {
      method,
      headers: {
        Authorization: `Bearer ${account}`,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const timeZone = "America/New_York";
  const dashboard = (date = "2026-11-01") =>
    `/dashboard?${new URLSearchParams({ date, timeZone })}`;

  test("persists goal changes, deduplicates concurrent submissions, respects DST and isolates accounts", async () => {
    expect(await (await send(dashboard())).json()).toEqual({
      entries: [],
      goalMl: null,
    });

    for (const goalMl of [1800, 2000]) {
      const response = await send("/goals/current", "alice", "PUT", {
        goalMl,
        timeZone,
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ goalMl, date: "2026-11-01" });
    }

    const entry = {
      id: crypto.randomUUID(),
      amountMl: 250,
      consumedAt: "2026-11-02T04:59:59.999Z",
    };
    const add = (input = entry, account = "alice") =>
      send("/intakes", account, "POST", input);
    const submissions = await Promise.all([add(), add()]);
    expect(submissions.map((response) => response.status).sort()).toEqual([
      200, 201,
    ]);
    for (const response of submissions)
      expect(await response.json()).toEqual(entry);

    const before = {
      ...entry,
      id: crypto.randomUUID(),
      consumedAt: "2026-11-01T03:59:59.999Z",
    };
    const after = {
      ...entry,
      id: crypto.randomUUID(),
      consumedAt: "2026-11-02T05:00:00.000Z",
    };
    expect((await add(before)).status).toBe(201);
    expect((await add(after)).status).toBe(201);
    expect(await (await send(dashboard())).json()).toEqual({
      goalMl: 2000,
      entries: [entry],
    });
    expect(await (await send(dashboard("2026-10-31"))).json()).toEqual({
      goalMl: null,
      entries: [before],
    });
    expect(await (await send(dashboard("2026-11-02"))).json()).toEqual({
      goalMl: 2000,
      entries: [after],
    });

    expect((await add({ ...entry, amountMl: 500 })).status).toBe(409);
    expect((await add(entry, "bob")).status).toBe(409);
    expect(await (await send(dashboard(), "bob")).json()).toEqual({
      goalMl: null,
      entries: [],
    });
    expect((await send(`/intakes/${entry.id}`, "bob", "DELETE")).status).toBe(
      404,
    );
    expect(await (await send(dashboard())).json()).toEqual({
      goalMl: 2000,
      entries: [entry],
    });
    expect((await send(`/intakes/${entry.id}`, "alice", "DELETE")).status).toBe(
      204,
    );
    expect(await (await send(dashboard())).json()).toEqual({
      goalMl: 2000,
      entries: [],
    });
  });
});
