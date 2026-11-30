import { Droplet, Target } from "lucide-react";
import { Label, PolarAngleAxis, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts";

import { Card, CardContent } from "@/shared/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/shared/components/ui/chart";
import { palette } from "@/shared/theme/palette";

type CardPercentageProps = {
  label: string;
  value: number;
  target: number | null;
  unit: string;
  color: string;
};

const CardPercentage = ({
  label,
  value,
  target,
  unit,
  color,
}: CardPercentageProps) => {
  const progress =
    target
      ? Math.max(0, Math.min((value / target) * 100, 100))
      : 0;

  const progressData = [
    {
      name: "progress",
      value: progress,
      fill: color,
    },
  ];

  const config = {
    progress: {
      label,
      color,
    },
  } satisfies ChartConfig;

  return (
    <Card className="min-w-0 rounded-lg border-flow-line bg-white/60 py-0 text-flow-ink shadow-none">
      <CardContent className="flex items-center gap-4 p-5 xl:p-6">
        <ChartContainer
          config={config}
          aria-label={target ? `${label}: ${Math.round(progress)}% of goal` : "No daily goal set"}
          role="img"
          className="aspect-square size-20 shrink-0 [&_.recharts-radial-bar-background-sector]:fill-flow-surface"
        >
          <RadialBarChart
            data={progressData}
            startAngle={90}
            endAngle={-270}
            innerRadius={29}
            outerRadius={39}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
            <RadialBar
              dataKey="value"
              background
              cornerRadius={8}
              fill={color}
              isAnimationActive={false}
            />

            <PolarRadiusAxis
              tick={false}
              tickLine={false}
              axisLine={false}
            >
              <Label
                content={({ viewBox }) => {
                  if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox)) {
                    return null;
                  }

                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan className="fill-flow-ink font-display text-base font-medium">
                        {target ? `${Math.round(progress)}%` : "-"}
                      </tspan>
                    </text>
                  );
                }}
              />
            </PolarRadiusAxis>
          </RadialBarChart>
        </ChartContainer>

        <div className="min-w-0">
          <p className="text-[11px] text-flow-muted">{label}</p>

          <p className="mt-1 font-display text-[26px] leading-tight font-medium text-flow-ink tabular-nums">
            {value.toLocaleString("en-US")}
            <span className="ml-1 text-sm font-normal">{unit}</span>
          </p>

          <p className="mt-1 text-[11px] text-flow-muted">{target ? `Goal: ${target.toLocaleString("en-US")} ${unit}` : "No goal set"}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export const Intakes = ({ totalMl, goalMl }: { totalMl: number; goalMl: number | null }) => {
  const metrics = [
    { label: "Daily Goal", value: goalMl, icon: Target },
    { label: "Remaining Today", value: goalMl === null ? null : Math.max(0, goalMl - totalMl), icon: Droplet },
  ];

  return (
    <section aria-label="Hydration overview" className="grid gap-4 lg:grid-cols-3">
      <CardPercentage
        label="Daily Intake"
        value={totalMl}
        target={goalMl}
        unit="ml"
        color={palette.flow.ink}
      />

      {metrics.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="min-w-0 rounded-lg border-flow-line bg-white/60 py-0 text-flow-ink shadow-none">
          <CardContent className="flex items-center gap-4 p-5 xl:p-6">
            <span className="grid size-20 shrink-0 place-items-center rounded-full bg-flow-surface"><Icon size={26} strokeWidth={1.5} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-[11px] text-flow-muted">{label}</p>
              <p className="mt-1 font-display text-[26px] leading-tight font-medium tabular-nums">
                {value === null ? "-" : <>{value.toLocaleString("en-US")}<span className="ml-1 text-sm font-normal">ml</span></>}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </section>
  );
};
