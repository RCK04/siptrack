import { expect, test } from "bun:test";

import type { HydrationChange } from "../types/hydration";
import { applyHydrationChange } from "./hydrationView";

import type { Dashboard, Intake } from "@/shared/contracts/hydration";

test("deduplicates a confirmed pending entry and rolls back only the failed entry", () => {
  const entry = (id: string, amountMl: number): Intake => ({ id, amountMl, consumedAt: "2026-11-01T04:00:00.000Z" });
  const first = entry("first", 250);
  const second = entry("second", 500);
  const confirmed: Dashboard = { goalMl: 2000, entries: [second] };
  const pending: HydrationChange[] = [{ kind: "add", entry: first }, { kind: "add", entry: second }];

  expect(pending.reduce(applyHydrationChange, confirmed).entries).toEqual([second, first]);
  expect(pending.slice(1).reduce(applyHydrationChange, confirmed).entries).toEqual([second]);
  expect(applyHydrationChange(confirmed, { kind: "remove", id: second.id }).entries).toEqual([]);
  expect(confirmed.entries).toEqual([second]);
});
