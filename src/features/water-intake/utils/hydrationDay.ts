import type { DashboardDay } from "@/shared/contracts/hydration";
import { calendarDate } from "@/shared/utils/calendarDate";

export const localDay = (instant = new Date()): DashboardDay => {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return { date: calendarDate(instant, timeZone), timeZone };
};

export const sameDay = (a: DashboardDay, b: DashboardDay) => a.date === b.date && a.timeZone === b.timeZone;
