import type { DailyGoal, Dashboard, DashboardDay, GoalInput, Intake } from "@/shared/contracts/hydration";
import { api, ApiError } from "@/shared/services/api";

export const createHydrationService = (getToken: () => Promise<string | null>) => {
  const authHeaders = async () => {
    const token = await getToken();
    if (!token) throw new ApiError(401, "Your session expired. Sign in to continue.");

    return { Authorization: `Bearer ${token}` };
  };

  return {
    async getDashboard(day: DashboardDay, signal?: AbortSignal) {
      const { data } = await api.get<Dashboard>("/dashboard", {
        params: day,
        headers: await authHeaders(),
        signal,
      });
      return data;
    },

    async addIntake(entry: Intake) {
      const { data } = await api.post<Intake>("/intakes", entry, { headers: await authHeaders() });
      return data;
    },

    async removeIntake(id: string) {
      const headers = await authHeaders();
      try {
        await api.delete(`/intakes/${id}`, { headers });
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
    },

    async saveGoal(goal: GoalInput) {
      const { data } = await api.put<DailyGoal>("/goals/current", goal, { headers: await authHeaders() });
      return data;
    },
  };
};
