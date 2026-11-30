import { UserButton, useSession } from "@clerk/react";
import { Navigate } from "@tanstack/react-router";

import {
  WaterIntakeDashboard,
  WaterIntakeLoading,
} from "./components/WaterIntakeDashboard";

export const WaterIntakePage = () => {
  const { isLoaded, session } = useSession();

  if (!isLoaded) return <WaterIntakeLoading />;
  if (!session)
    return (
      <Navigate
        to="/sign-in/$"
        params={{ _splat: "" }}
        search={{ redirect_url: "/app" }}
      />
    );

  return (
    <WaterIntakeDashboard
      key={session.id}
      sessionId={session.id}
      getToken={() => session.getToken()}
      account={<UserButton />}
    />
  );
};
