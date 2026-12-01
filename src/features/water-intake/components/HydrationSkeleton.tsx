export const HydrationSkeleton = () => (
  <div role="status">
    <span className="sr-only">Loading your hydration dashboard...</span>
    <div aria-hidden="true" className="flex flex-col motion-safe:animate-pulse lg:block">
      <div className="order-2 mt-8 grid gap-4 lg:mt-0 lg:grid-cols-3">
        {[0, 1, 2].map(index => (
          <div key={index} className="flex items-center gap-4 rounded-lg border border-flow-line bg-white/60 p-5 xl:p-6">
            <div className="size-20 shrink-0 rounded-full bg-flow-track" />
            <div className="grid min-w-0 flex-1 gap-2">
              <div className="h-3 w-full max-w-24 rounded bg-flow-track" />
              <div className="h-7 w-full max-w-32 rounded bg-flow-track" />
            </div>
          </div>
        ))}
      </div>
      <div className="contents lg:mt-10 lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:gap-12 lg:border-t lg:border-flow-line lg:pt-8">
        <div className="order-1 grid content-start gap-5 border-t border-flow-line pt-8 lg:border-t-0 lg:pt-0">
          <div className="h-7 w-28 rounded bg-flow-track" />
          <div className="h-14 w-36 rounded bg-flow-track" />
          <div className="h-2 rounded-full bg-flow-track" />
          <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map(index => <div key={index} className="h-11 rounded-full bg-flow-track" />)}</div>
        </div>
        <div className="order-3 mt-8 grid gap-5 border-t border-flow-line pt-8 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
          <div className="h-7 w-36 rounded bg-flow-track" />
          {[0, 1].map(index => <div key={index} className="h-10 rounded bg-flow-track" />)}
        </div>
      </div>
    </div>
  </div>
);
