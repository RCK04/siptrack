import { Hono } from "hono";
import { healthRoutes } from "./routes/health";
import { createHydrationRoutes } from "./routes/hydration";

export const createApi = () => {
  const app = new Hono().basePath("/api");

  app.route("/health", healthRoutes);
  app.route("/", createHydrationRoutes());

  return app;
};

export const api = createApi();
