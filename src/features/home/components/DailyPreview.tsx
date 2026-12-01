import { useState } from "react";
import { Check, Droplet, RotateCcw } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";

export const DailyPreview = () => {
  const [amount, setAmount] = useState(0);
  const goal = 2000;
  const percentage = Math.round((amount / goal) * 100);

  return (
    <div className="home-preview">
      <div className="home-preview-header">
        <span className="home-label">Example day</span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Reset the example day"
          title="Reset preview"
          onClick={() => setAmount(0)}
        >
          <RotateCcw aria-hidden="true" />
        </Button>
      </div>
      <div className="home-preview-value" aria-live="polite" aria-atomic="true">
        <span>
          {(amount / 1000).toFixed(2)}
          <small> L</small>
        </span>
        <span className="home-preview-goal">of 2.00 L</span>
      </div>
      <Progress
        value={amount}
        max={goal}
        aria-label="Example daily hydration progress"
        className="home-preview-progress"
      />
      <div className="home-preview-status">
        <span>
          {amount === goal ? (
            <>
              <Check size={14} aria-hidden="true" /> Goal reached
            </>
          ) : (
            "Every sip adds up"
          )}
        </span>
        <span>{percentage}%</span>
      </div>
      <div className="home-preview-buttons">
        {[250, 500].map((volume) => (
          <Button
            key={volume}
            variant="outline"
            disabled={amount === goal}
            onClick={() =>
              setAmount((current) => Math.min(current + volume, goal))
            }
          >
            <Droplet aria-hidden="true" /> + {volume} ml
          </Button>
        ))}
      </div>
      <p className="home-preview-note">
        Just a preview. Track your own day in the app.
      </p>
    </div>
  );
};
