import { useState } from "react";
import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";

import { createHydrationService } from "../services/hydration.service";
import type { HydrationChange } from "../types/hydration";
import { localDay, sameDay } from "../utils/hydrationDay";
import { applyHydrationChange } from "../utils/hydrationView";
import { useLocalDay } from "./useLocalDay";

import type { Dashboard, DashboardDay } from "@/shared/contracts/hydration";
import { ApiError } from "@/shared/services/api";

type Operation = { day: DashboardDay; change: HydrationChange };
type Failure = { operation: Operation; message: string };

export const useHydration = (sessionId: string, getToken: () => Promise<string | null>) => {
  const service = createHydrationService(getToken);
  const client = useQueryClient();
  const day = useLocalDay();
  const scope = ["hydration", sessionId] as const;
  const mutationKey = [...scope, "change"] as const;
  const queryKey = (target: DashboardDay) => [...scope, target.date, target.timeZone] as const;
  const [failures, setFailures] = useState<Failure[]>([]);

  const query = useQuery({
    queryKey: queryKey(day),
    queryFn: ({ signal }) => service.getDashboard(day, signal),
    staleTime: 15_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
    networkMode: "always",
    retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status < 500),
  });

  const { mutate } = useMutation({
    mutationKey,
    networkMode: "always",
    mutationFn: async (operation: Operation): Promise<Operation> => {
      const { change, day } = operation;
      switch (change.kind) {
        case "add": {
          const entry = await service.addIntake(change.entry);
          return { day, change: { kind: "add", entry } };
        }
        case "remove":
          await service.removeIntake(change.id);
          return operation;
        case "goal": {
          const { date, goalMl } = await service.saveGoal({ goalMl: change.goalMl, timeZone: day.timeZone });
          return { day: { ...day, date }, change: { kind: "goal", goalMl } };
        }
      }
    },
    onSuccess: async ({ day, change }) => {
      const key = queryKey(day);
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<Dashboard>(key, current => current && applyHydrationChange(current, change));
    },
    onError: (error, operation) => {
      const message = error instanceof ApiError ? error.message : "Connection lost. Please try again.";
      setFailures(current => [...current, { operation, message }]);
    },
    onSettled: () => { void client.invalidateQueries({ queryKey: scope }); },
  });

  const pending = useMutationState({
    filters: { mutationKey, exact: true, status: "pending" },
    select: mutation => mutation.state.variables as Operation | undefined,
  });
  const todayChanges = pending.flatMap(operation => operation && sameDay(operation.day, day) ? [operation.change] : []);
  const dashboard = query.data && todayChanges.reduce(applyHydrationChange, query.data);

  const dismissFailure = (failure: Failure) => setFailures(current => current.filter(item => item !== failure));

  return {
    query,
    dashboard,
    todayChanges,
    savingGoal: pending.some(operation => operation?.change.kind === "goal"),
    failures,
    dismissFailure,
    retryFailure: (failure: Failure) => {
      dismissFailure(failure);
      mutate(failure.operation);
    },
    addIntake: (amountMl: number) => {
      const consumedAt = new Date();
      mutate({
        day: localDay(consumedAt),
        change: { kind: "add", entry: { id: crypto.randomUUID(), amountMl, consumedAt: consumedAt.toISOString() } },
      });
    },
    removeIntake: (id: string) => mutate({ day, change: { kind: "remove", id } }),
    setGoal: (goalMl: number) => mutate({ day: localDay(), change: { kind: "goal", goalMl } }),
  };
};
