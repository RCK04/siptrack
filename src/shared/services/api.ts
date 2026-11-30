import axios from "axios";

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export const api = axios.create({
  baseURL: "/api",
  adapter: "fetch",
  withCredentials: false,
  withXSRFToken: false,
});

api.interceptors.response.use(undefined, (error: unknown) => {
  if (!axios.isAxiosError<{ error?: unknown }>(error) || !error.response) throw error;

  const { status, data } = error.response;
  const message = typeof data?.error === "string" ? data.error : "The request failed. Please try again.";
  throw new ApiError(status, message);
});
