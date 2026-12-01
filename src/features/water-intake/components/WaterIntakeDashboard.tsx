import { useState, type FormEvent, type PropsWithChildren, type ReactNode } from "react";
import { Droplet, Trash2, Waves } from "lucide-react";

import { useHydration } from "../hooks/useHydration";
import { HydrationSkeleton } from "./HydrationSkeleton";
import { Intakes } from "./Intakes";

import { Footer } from "@/shared/components/layouts/Footer";
import Header from "@/shared/components/layouts/Header";
import { PageShell } from "@/shared/components/layouts/PageShell";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Progress } from "@/shared/components/ui/progress";
import { volumeMl } from "@/shared/contracts/hydration";

const primaryButton = "rounded-full bg-flow-ink text-flow-paper shadow-none hover:bg-teal-700";
const outlineButton = "rounded-full border-flow-line bg-transparent text-flow-ink shadow-none hover:bg-flow-hover hover:text-flow-ink";
const formatMl = (amount: number) => amount.toLocaleString("en-US");
const formatLiters = (amount: number) => (amount / 1000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });

const HydrationLayout = ({ account, action, children }: PropsWithChildren<{ account?: ReactNode; action?: ReactNode }>) => (
  <PageShell>
    <Header section="Your daily hydration">{account}</Header>
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1480px] flex-1 px-6 pt-10 pb-14 focus:outline-none md:px-10 lg:px-16 lg:pt-14">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-4 flex items-center gap-2 text-xs font-medium"><Waves size={17} aria-hidden="true" />One sip at a time.</p>
          <h1 className="font-display text-[34px] leading-[1.12] font-medium md:text-[42px]">Find your daily flow.</h1>
          <p className="mt-3 text-sm text-flow-muted">Your water, your pace. A little progress every day.</p>
        </div>
        {action}
      </div>
      {children}
    </main>
    <div className="mx-auto w-full max-w-[1480px] px-6 md:px-10 lg:px-16">
      <Footer><span>Small sips. Better days.</span></Footer>
    </div>
  </PageShell>
);

export const WaterIntakeLoading = ({ account }: { account?: ReactNode }) => (
  <HydrationLayout account={account}><HydrationSkeleton /></HydrationLayout>
);

export const WaterIntakeDashboard = ({ account, sessionId, getToken }: {
  account?: ReactNode;
  sessionId: string;
  getToken: () => Promise<string | null>;
}) => {
  const hydration = useHydration(sessionId, getToken);
  const { query, dashboard } = hydration;
  const [editor, setEditor] = useState<"goal" | "intake" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  if (query.isPending) return <WaterIntakeLoading account={account} />;

  if (!dashboard) {
    return (
      <HydrationLayout account={account}>
        <div className="border-t border-flow-line py-8">
          <p role="alert" className="text-sm text-flow-ink">Could not load your hydration data. {query.error?.message}</p>
          <Button variant="outline" className={`mt-4 ${outlineButton}`} disabled={query.isFetching} onClick={() => void query.refetch()}>Try again</Button>
        </div>
      </HydrationLayout>
    );
  }

  const { goalMl, entries } = dashboard;
  const totalMl = entries.reduce((sum, entry) => sum + entry.amountMl, 0);
  const remainingMl = goalMl ? Math.max(0, goalMl - totalMl) : null;
  const percent = goalMl ? Math.min(100, Math.round(totalMl / goalMl * 100)) : null;
  const pendingIds = new Set(hydration.todayChanges.flatMap(change => change.kind === "add" ? [change.entry.id] : []));

  const toggleEditor = (next: "goal" | "intake") => {
    setFormError(null);
    setEditor(current => current === next ? null : next);
  };

  const submitVolume = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = volumeMl.safeParse(Number(new FormData(event.currentTarget).get("volume")));
    if (!amount.success) return setFormError("Enter a whole number between 1 and 100,000 ml.");

    if (editor === "goal") {
      if (hydration.savingGoal) return;
      hydration.setGoal(amount.data);
    } else {
      hydration.addIntake(amount.data);
    }
    setEditor(null);
    setFormError(null);
  };

  return (
    <HydrationLayout account={account} action={(
      <Button variant="outline" className={outlineButton} aria-expanded={editor === "goal"} disabled={hydration.savingGoal} onClick={() => toggleEditor("goal")}>
        {hydration.savingGoal ? "Saving goal..." : goalMl ? "Edit daily goal" : "Set daily goal"}
      </Button>
    )}>
      {query.isRefetchError && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-flow-line bg-white/60 px-4 py-2">
          <p role="status" className="text-sm text-flow-muted">Could not refresh your data.</p>
          <Button size="sm" variant="outline" className={outlineButton} disabled={query.isFetching} onClick={() => void query.refetch()}>Refresh</Button>
        </div>
      )}

      {hydration.failures.map((failure, index) => (
        <div key={index} className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-white/60 px-4 py-2">
          <p role="alert" className="text-sm text-destructive">{failure.message}</p>
          <div className="flex gap-2">
            {failure.operation.change.kind === "add" && <Button size="sm" variant="outline" className={outlineButton} onClick={() => hydration.retryFailure(failure)}>Retry entry</Button>}
            <Button size="sm" variant="ghost" onClick={() => hydration.dismissFailure(failure)}>Dismiss</Button>
          </div>
        </div>
      ))}

      <div className="flex flex-col lg:block">
        <div className="order-2 mt-8 lg:mt-0"><Intakes totalMl={totalMl} goalMl={goalMl} /></div>
        <div className="contents lg:mt-10 lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:gap-12 lg:border-t lg:border-flow-line lg:pt-8">
          <section aria-labelledby="daily-log-title" className="order-1 border-t border-flow-line pt-8 lg:border-t-0 lg:pt-0">
            <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 id="daily-log-title" className="font-display text-2xl font-medium">Daily log</h2>
                <p className="mt-2 text-[13px] text-flow-muted">Every glass is a little step toward your goal.</p>
              </div>
              {percent !== null && <span className="rounded-full bg-flow-surface px-3 py-1 text-xs font-medium">{percent}%</span>}
            </div>

            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2" role="status">
              <p className="font-display text-[56px] leading-none font-medium tabular-nums">{formatLiters(totalMl)}<span className="ml-1 text-2xl">L</span></p>
              {goalMl && <p className="text-xs text-flow-muted">of {formatLiters(goalMl)} L today</p>}
            </div>
            {goalMl && (
              <>
                <Progress value={Math.min(totalMl, goalMl)} max={goalMl} aria-label="Daily water intake" className="h-2 bg-flow-track" indicatorClassName="bg-none bg-flow-ink" />
                <p className="mt-3 text-right text-[11px] text-flow-muted">{remainingMl ? `${formatMl(remainingMl)} ml to go` : "Goal reached"}</p>
              </>
            )}

            <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
              <Button className={`h-11 px-2 text-xs sm:text-sm ${primaryButton}`} onClick={() => hydration.addIntake(250)}><Droplet aria-hidden="true" className="hidden min-[360px]:block" />+250 ml</Button>
              <Button variant="outline" className={`h-11 px-2 text-xs sm:text-sm ${outlineButton}`} onClick={() => hydration.addIntake(500)}>+500 ml</Button>
              <Button variant="outline" className={`h-11 px-2 text-xs sm:text-sm ${outlineButton}`} aria-expanded={editor === "intake"} onClick={() => toggleEditor("intake")}>Custom</Button>
            </div>

            {editor && (
              <form key={editor} onSubmit={submitVolume} className="mt-5 grid gap-3 rounded-lg border border-flow-line bg-white/60 p-4">
                <Label htmlFor="hydration-volume">{editor === "goal" ? "Daily goal (ml)" : "Water intake (ml)"}</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input autoFocus id="hydration-volume" name="volume" type="number" inputMode="numeric" required min={1} max={100_000} step={1} defaultValue={editor === "goal" ? goalMl ?? undefined : undefined} className="min-w-24 flex-1 border-flow-line" />
                  <Button type="submit" className={primaryButton}>{editor === "goal" ? "Save goal" : "Add water"}</Button>
                  <Button type="button" variant="ghost" onClick={() => setEditor(null)}>Cancel</Button>
                </div>
                {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
              </form>
            )}
          </section>

          <section aria-labelledby="entries-title" className="order-3 mt-8 border-t border-flow-line pt-8 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
            <h2 id="entries-title" className="font-display text-2xl font-medium">Latest entries</h2>
            {entries.length === 0 ? (
              <p className="mt-5 text-sm text-flow-muted">No water logged today.</p>
            ) : (
              <ul className="mt-5 divide-y divide-flow-line">
                {entries.map(entry => (
                  <li key={entry.id} className="flex flex-wrap items-center gap-3 py-3 sm:gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-flow-surface"><Droplet size={19} strokeWidth={1.5} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1 font-display text-lg font-medium tabular-nums">{formatMl(entry.amountMl)} <span className="text-sm font-normal">ml</span></span>
                    {pendingIds.has(entry.id) ? (
                      <span role="status" className="py-2 text-xs text-flow-muted">Saving...</span>
                    ) : (
                      <>
                        <time dateTime={entry.consumedAt} className="text-xs text-flow-muted tabular-nums">{new Date(entry.consumedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</time>
                        <Button variant="ghost" size="icon" title="Remove entry" aria-label={`Remove ${formatMl(entry.amountMl)} ml entry`} onClick={() => hydration.removeIntake(entry.id)}>
                          <Trash2 size={16} aria-hidden="true" />
                        </Button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </HydrationLayout>
  );
};
