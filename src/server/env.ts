const getRequiredEnv = (key: string) => {
  const value = process.env[key];

  if (!value) {
    throw new Error(`${key} is required.`);
  }

  return value;
};

export const serverEnv = {
  databaseUrl: () => getRequiredEnv("DATABASE_URL"),
  clerk: () => ({
    secretKey: getRequiredEnv("CLERK_SECRET_KEY"),
    publishableKey: getRequiredEnv("BUN_PUBLIC_CLERK_PUBLISHABLE_KEY"),
  }),
  authorizedParties: () => {
    const port = process.env.APP_PORT || process.env.PORT || "3000";
    const renderOrigin = process.env.RENDER_EXTERNAL_URL;
    return [
      ...(renderOrigin ? [renderOrigin] : [`http://localhost:${port}`, `http://127.0.0.1:${port}`]),
      ...(process.env.CLERK_AUTHORIZED_PARTIES?.split(",").map(origin => origin.trim()) ?? []),
    ].filter(Boolean);
  },
};
