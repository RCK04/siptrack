import { z } from "zod";

export const volumeMl = z.number().int().min(1).max(100_000);
export const intakeId = z.uuid();

const timeZone = z
  .string()
  .max(100)
  .regex(/^[A-Za-z][\w/+\-]*$/)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  });

const supportedYear = (value: string) => !value.startsWith("0000-");

export const dashboardQuery = z.strictObject({
  date: z.iso.date().refine(supportedYear),
  timeZone,
});
export const intakeInput = z.strictObject({
  id: intakeId,
  amountMl: volumeMl,
  consumedAt: z.iso.datetime({ precision: 3 }).refine(supportedYear),
});
export const goalInput = z.strictObject({ goalMl: volumeMl, timeZone });

export type DashboardDay = z.infer<typeof dashboardQuery>;
export type Intake = z.infer<typeof intakeInput>;
export type GoalInput = z.infer<typeof goalInput>;
export type DailyGoal = { date: string; goalMl: number };
export type Dashboard = { goalMl: number | null; entries: Intake[] };
