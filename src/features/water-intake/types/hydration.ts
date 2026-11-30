import type { Intake } from "@/shared/contracts/hydration";

export type HydrationChange =
  | { kind: "add"; entry: Intake }
  | { kind: "remove"; id: string }
  | { kind: "goal"; goalMl: number };
