import { afterEach, expect, test } from "bun:test";

import { createHydrationService } from "./hydration.service";

import { api } from "@/shared/services/api";

const { baseURL, env } = api.defaults;
const day = { date: "2026-11-30", timeZone: "America/Bahia" };
const entry = {
  id: "9c6d77b8-5439-4337-9751-fb66efad84e7",
  amountMl: 250,
  consumedAt: "2026-11-30T13:00:00.000Z",
};

const mockHttp = (handle: (request: Request) => Response | Promise<Response>) => {
  api.defaults.baseURL = "http://siptrack.test/api";
  api.defaults.env = { ...env, fetch: (input, init) => Promise.resolve(handle(new Request(input, init))) };
};

afterEach(() => {
  api.defaults.baseURL = baseURL;
  api.defaults.env = env;
});

test("sends the expected routes and obtains a new token for each request", async () => {
  const requests: Request[] = [];
  mockHttp(request => {
    requests.push(request);
    if (request.method === "GET") return Response.json({ goalMl: 2000, entries: [] });
    if (request.method === "PUT") return Response.json({ goalMl: 2100, date: day.date });
    if (request.method === "DELETE") return Response.json({ error: "Intake not found." }, { status: 404 });
    return Response.json(entry, { status: 201 });
  });
  let token = 0;
  const service = createHydrationService(async () => `session-${++token}`);

  expect(await service.getDashboard(day)).toEqual({ goalMl: 2000, entries: [] });
  expect(await service.addIntake(entry)).toEqual(entry);
  expect(await service.saveGoal({ goalMl: 2100, timeZone: day.timeZone })).toEqual({ goalMl: 2100, date: day.date });
  expect(await service.removeIntake(entry.id)).toBeUndefined();

  expect(requests.map(request => [request.method, new URL(request.url).pathname, request.headers.get("Authorization")])).toEqual([
    ["GET", "/api/dashboard", "Bearer session-1"],
    ["POST", "/api/intakes", "Bearer session-2"],
    ["PUT", "/api/goals/current", "Bearer session-3"],
    ["DELETE", `/api/intakes/${entry.id}`, "Bearer session-4"],
  ]);
  expect(Object.fromEntries(new URL(requests[0]!.url).searchParams)).toEqual(day);
  expect(await requests[1]!.json()).toEqual(entry);
  expect(await requests[2]!.json()).toEqual({ goalMl: 2100, timeZone: day.timeZone });
});

test("preserves HTTP errors and skips the request when the Clerk session is missing", async () => {
  let calls = 0;
  mockHttp(() => {
    calls++;
    return Response.json({ error: "Try again later." }, { status: 503 });
  });

  await expect(createHydrationService(async () => null).getDashboard(day)).rejects.toMatchObject({ status: 401 });
  expect(calls).toBe(0);
  await expect(createHydrationService(async () => "session").getDashboard(day)).rejects.toMatchObject({
    status: 503,
    message: "Try again later.",
  });
});

test("passes the query abort signal to the transport", async () => {
  const controller = new AbortController();
  const started = Promise.withResolvers<void>();
  mockHttp(request => new Promise((_, reject) => {
    request.signal.addEventListener("abort", () => reject(request.signal.reason), { once: true });
    started.resolve();
  }));

  const response = createHydrationService(async () => "session").getDashboard(day, controller.signal);
  await Promise.race([started.promise, response]);
  controller.abort();
  await expect(response).rejects.toMatchObject({ code: "ERR_CANCELED" });
});
