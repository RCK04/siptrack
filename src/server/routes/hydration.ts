import { Hono } from "hono";

import { createHydrationStore } from "../db/hydration";
import { requireAuth, type AuthEnv } from "../middleware/auth";

import {
  dashboardQuery,
  goalInput,
  intakeId,
  intakeInput,
} from "@/shared/contracts/hydration";
import { calendarDate } from "@/shared/utils/calendarDate";

const loadStore = async () => createHydrationStore((await import("../db")).db);

export const createHydrationRoutes = ({
  authenticate,
  getStore = loadStore,
  now = () => new Date(),
}: {
  authenticate?: Parameters<typeof requireAuth>[0];
  getStore?: typeof loadStore;
  now?: () => Date;
} = {}) => {
  const auth = requireAuth(authenticate);

  return new Hono<AuthEnv>()
    .onError((_error, c) => {
      console.error(
        "Hydration API request failed. Check database connectivity and migrations.",
      );
      return c.json(
        { error: "Could not complete the request. Please try again." },
        500,
      );
    })
    .get("/dashboard", auth, async (c) => {
      const input = dashboardQuery.safeParse(c.req.query());
      if (!input.success)
        return c.json(
          { error: "A valid date and time zone are required." },
          400,
        );

      const store = await getStore();
      return c.json(
        await store.dashboard(
          await store.userId(c.var.clerkUserId),
          input.data,
        ),
      );
    })
    .put("/goals/current", auth, async (c) => {
      const input = goalInput.safeParse(await c.req.json().catch(() => null));
      if (!input.success)
        return c.json(
          { error: "Enter a valid daily goal in milliliters." },
          400,
        );

      const store = await getStore();
      const { timeZone, goalMl } = input.data;
      return c.json(
        await store.setGoal(
          await store.userId(c.var.clerkUserId),
          calendarDate(now(), timeZone),
          goalMl,
        ),
      );
    })
    .post("/intakes", auth, async (c) => {
      const input = intakeInput.safeParse(await c.req.json().catch(() => null));
      if (!input.success)
        return c.json({ error: "Enter a valid water intake." }, 400);

      const store = await getStore();
      const result = await store.addIntake(
        await store.userId(c.var.clerkUserId),
        input.data,
      );
      if (!result)
        return c.json({ error: "This intake ID is already in use." }, 409);
      return c.json(result.entry, result.created ? 201 : 200);
    })
    .delete("/intakes/:id", auth, async (c) => {
      const id = intakeId.safeParse(c.req.param("id"));
      if (!id.success) return c.json({ error: "Invalid intake ID." }, 400);

      const store = await getStore();
      const deleted = await store.removeIntake(
        await store.userId(c.var.clerkUserId),
        id.data,
      );
      if (!deleted) return c.json({ error: "Intake not found." }, 404);
      return c.body(null, 204);
    });
};
