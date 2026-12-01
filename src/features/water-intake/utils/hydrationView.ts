import type { HydrationChange } from "../types/hydration";

import type { Dashboard } from "@/shared/contracts/hydration";

export const applyHydrationChange = (dashboard: Dashboard, change: HydrationChange): Dashboard => {
  switch (change.kind) {
    case "goal":
      return { ...dashboard, goalMl: change.goalMl };
    case "remove":
      return { ...dashboard, entries: dashboard.entries.filter(entry => entry.id !== change.id) };
    case "add": {
      const entry = change.entry;
      const entries = [entry, ...dashboard.entries.filter(item => item.id !== entry.id)];
      entries.sort((a, b) => b.consumedAt.localeCompare(a.consumedAt) || b.id.localeCompare(a.id));
      return { ...dashboard, entries };
    }
  }
};
