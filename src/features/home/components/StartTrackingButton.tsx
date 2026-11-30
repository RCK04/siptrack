import { useAuth } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/shared/components/ui/button";

export const StartTrackingButton = ({ className = "" }: { className?: string }) => {
  const { isSignedIn } = useAuth();
  const content = (
    <>
      {isSignedIn ? "Open dashboard" : "Start tracking"}
      <span className="home-button-icon">
        <ArrowUpRight aria-hidden="true" />
      </span>
    </>
  );

  return (
    <Button asChild className={`home-start-button ${className}`}>
      {isSignedIn ? (
        <Link to="/app">{content}</Link>
      ) : (
        <Link to="/sign-up/$" params={{ _splat: "" }}>
          {content}
        </Link>
      )}
    </Button>
  );
};
