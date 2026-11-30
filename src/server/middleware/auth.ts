import { createClerkClient } from "@clerk/backend";
import { createMiddleware } from "hono/factory";
import { serverEnv } from "../env";

type SessionLookup = (request: Request) => Promise<string | null>;
export type AuthEnv = { Variables: { clerkUserId: string } };

let clerk: ReturnType<typeof createClerkClient> | undefined;

const getClerkUser: SessionLookup = async request => {
  if (!/^Bearer \S+$/i.test(request.headers.get("Authorization") ?? "")) return null;

  clerk ??= createClerkClient(serverEnv.clerk());
  const state = await clerk.authenticateRequest(request, {
    acceptsToken: "session_token",
    authorizedParties: serverEnv.authorizedParties(),
  });

  return state.isAuthenticated ? state.toAuth().userId : null;
};

export const requireAuth = (authenticate = getClerkUser) => createMiddleware<AuthEnv>(async (c, next) => {
  c.header("Cache-Control", "private, no-store");

  let clerkUserId: string | null;
  try {
    clerkUserId = await authenticate(c.req.raw);
  } catch {
    console.error("Could not verify the Clerk session. Check server authentication configuration.");
    return c.json({ error: "Authentication is temporarily unavailable." }, 503);
  }

  if (!clerkUserId) return c.json({ error: "Sign in to continue." }, 401);

  c.set("clerkUserId", clerkUserId);
  return next();
});
