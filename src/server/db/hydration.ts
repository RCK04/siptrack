import { and, desc, eq, gte, lt, lte, sql } from "drizzle-orm";

import type { Database } from "./index";
import { users, waterGoals, waterIntakes } from "./schema";

import type { Dashboard, DashboardDay, Intake } from "@/shared/contracts/hydration";

const intakeFields = {
  id: waterIntakes.id,
  amountMl: waterIntakes.amountMl,
  consumedAt: waterIntakes.consumedAt,
};

const serializeIntake = (row: {
  id: string;
  amountMl: number;
  consumedAt: Date;
}): Intake => ({
  ...row,
  consumedAt: row.consumedAt.toISOString(),
});

export const createHydrationStore = (db: Database) => ({
  userId: async (clerkUserId: string) => {
    const find = async () =>
      (
        await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.clerkUserId, clerkUserId))
          .limit(1)
      )[0];
    const existing = await find();
    if (existing) return existing.id;

    const [created] = await db
      .insert(users)
      .values({ clerkUserId })
      .onConflictDoNothing({ target: users.clerkUserId })
      .returning({ id: users.id });
    const user = created ?? (await find());
    if (!user) throw new Error("Could not resolve the local user.");
    return user.id;
  },

  dashboard: async (
    userId: string,
    { date, timeZone }: DashboardDay,
  ): Promise<Dashboard> => {
    const start = sql`(cast(${date} as date)::timestamp at time zone ${timeZone})`;
    const end = sql`((cast(${date} as date) + 1)::timestamp at time zone ${timeZone})`;
    const [[goal], entries] = await Promise.all([
      db
        .select({ goalMl: waterGoals.dailyTargetMl, endsOn: waterGoals.endsOn })
        .from(waterGoals)
        .where(
          and(eq(waterGoals.userId, userId), lte(waterGoals.startsOn, date)),
        )
        .orderBy(desc(waterGoals.startsOn))
        .limit(1),
      db
        .select(intakeFields)
        .from(waterIntakes)
        .where(
          and(
            eq(waterIntakes.userId, userId),
            gte(waterIntakes.consumedAt, start),
            lt(waterIntakes.consumedAt, end),
          ),
        )
        .orderBy(desc(waterIntakes.consumedAt), desc(waterIntakes.id)),
    ]);

    return {
      goalMl:
        goal && (!goal.endsOn || goal.endsOn >= date) ? goal.goalMl : null,
      entries: entries.map(serializeIntake),
    };
  },

  setGoal: async (userId: string, date: string, goalMl: number) => {
    await db
      .insert(waterGoals)
      .values({ userId, startsOn: date, dailyTargetMl: goalMl })
      .onConflictDoUpdate({
        target: [waterGoals.userId, waterGoals.startsOn],
        set: { dailyTargetMl: goalMl, endsOn: null, updatedAt: new Date() },
      });
    return { date, goalMl };
  },

  addIntake: async (userId: string, input: Intake) => {
    const [created] = await db
      .insert(waterIntakes)
      .values({ ...input, userId, consumedAt: new Date(input.consumedAt) })
      .onConflictDoNothing({ target: waterIntakes.id })
      .returning(intakeFields);
    if (created) return { entry: serializeIntake(created), created: true };

    const [row] = await db
      .select(intakeFields)
      .from(waterIntakes)
      .where(
        and(eq(waterIntakes.id, input.id), eq(waterIntakes.userId, userId)),
      )
      .limit(1);
    if (!row) return null;

    const entry = serializeIntake(row);
    if (
      entry.amountMl !== input.amountMl ||
      entry.consumedAt !== input.consumedAt
    )
      return null;
    return { entry, created: false };
  },

  removeIntake: async (userId: string, id: string) => {
    const [deleted] = await db
      .delete(waterIntakes)
      .where(and(eq(waterIntakes.id, id), eq(waterIntakes.userId, userId)))
      .returning({ id: waterIntakes.id });
    return Boolean(deleted);
  },
});
