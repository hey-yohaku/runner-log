function Bar({ className = '' }: { className?: string }) {
  return <div className={`rounded-md bg-subtle ${className}`} />
}

export function RouteMapSkeleton() {
  return (
    <section className="card col-span-12 overflow-hidden lg:col-span-7" aria-hidden>
      <div className="h-[340px] w-full animate-pulse bg-subtle sm:h-[400px] lg:h-[452px]" />
    </section>
  )
}

export function ChartSkeleton({ className = '' }: { className?: string }) {
  return (
    <section className={`card col-span-12 flex flex-col p-5 ${className}`} aria-hidden>
      <div className="mb-4 flex items-start justify-between">
        <div className="space-y-2">
          <Bar className="h-3 w-24 animate-pulse" />
          <Bar className="h-2.5 w-32 animate-pulse" />
        </div>
        <Bar className="h-7 w-24 animate-pulse" />
      </div>
      <div className="h-[228px] w-full animate-pulse rounded-lg bg-subtle/70" />
    </section>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-canvas text-fg" aria-busy="true" aria-label="正在加载跑步数据">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/65 backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
            <Bar className="h-3.5 w-16 animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-[72px] animate-pulse rounded-full bg-subtle" />
            <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-5 md:px-6 md:py-6">
        <div className="grid grid-cols-12 gap-4">
          {/* Hero + Map */}
          <section className="card col-span-12 flex min-h-[320px] flex-col justify-between p-5 lg:col-span-5 lg:p-6" aria-hidden>
            <div>
              <Bar className="h-2.5 w-24 animate-pulse" />
              <Bar className="mt-3 h-14 w-48 animate-pulse md:h-16" />
            </div>
            <div className="mt-5">
              <div className="mb-2 flex justify-between">
                <Bar className="h-2.5 w-20 animate-pulse" />
                <Bar className="h-2.5 w-16 animate-pulse" />
              </div>
              <div className="h-12 w-full animate-pulse rounded-lg bg-subtle/70" />
            </div>
            <div className="mt-6 grid grid-cols-4 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-card px-3 py-3">
                  <Bar className="h-2 w-12 animate-pulse" />
                  <Bar className="mt-2 h-3.5 w-16 animate-pulse" />
                </div>
              ))}
            </div>
          </section>
          <RouteMapSkeleton />

          {/* Heatmap + Latest + PR */}
          <section className="card col-span-12 flex min-h-[300px] flex-col p-5 lg:col-span-6" aria-hidden>
            <div className="flex justify-between">
              <div className="space-y-2">
                <Bar className="h-3 w-28 animate-pulse" />
                <Bar className="h-2.5 w-24 animate-pulse" />
              </div>
              <Bar className="h-2.5 w-16 animate-pulse" />
            </div>
            <div className="mt-6 grid flex-1 grid-cols-12 gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="col-span-1 flex flex-col gap-1.5">
                  {Array.from({ length: 7 }).map((__, j) => (
                    <div key={j} className="aspect-square animate-pulse rounded-[2px] bg-subtle" />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-card px-3 py-2.5">
                  <Bar className="h-2 w-12 animate-pulse" />
                  <Bar className="mt-1.5 h-3 w-10 animate-pulse" />
                </div>
              ))}
            </div>
          </section>
          <section className="card col-span-12 flex min-h-[300px] flex-col p-5 md:col-span-6 lg:col-span-3" aria-hidden>
            <Bar className="h-3 w-24 animate-pulse" />
            <div className="mt-3 flex-1 animate-pulse rounded-xl bg-subtle/70" />
            <Bar className="mt-3 h-3.5 w-32 animate-pulse" />
            <Bar className="mt-4 h-8 w-24 animate-pulse" />
          </section>
          <section className="card col-span-12 flex min-h-[300px] flex-col p-5 md:col-span-6 lg:col-span-3" aria-hidden>
            <Bar className="h-3 w-24 animate-pulse" />
            <div className="mt-4 flex-1 space-y-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="space-y-1.5">
                    <Bar className="h-2.5 w-16 animate-pulse" />
                    <Bar className="h-2 w-24 animate-pulse" />
                  </div>
                  <Bar className="h-3.5 w-12 animate-pulse" />
                </div>
              ))}
            </div>
          </section>

          {/* Charts + HR */}
          <ChartSkeleton className="lg:col-span-5" />
          <ChartSkeleton className="lg:col-span-4" />
          <section className="card col-span-12 flex min-h-[300px] flex-col p-5 md:col-span-6 lg:col-span-3" aria-hidden>
            <Bar className="h-3 w-24 animate-pulse" />
            <div className="mt-5 flex-1 space-y-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between">
                    <Bar className="h-2.5 w-16 animate-pulse" />
                    <Bar className="h-2.5 w-8 animate-pulse" />
                  </div>
                  <div className="h-1.5 animate-pulse rounded-full bg-subtle" />
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Bar className="h-6 w-20 animate-pulse" />
              <Bar className="h-6 w-20 animate-pulse" />
            </div>
          </section>

          {/* Table */}
          <section className="card col-span-12 flex flex-col p-5" aria-hidden>
            <div className="flex justify-between">
              <div className="space-y-2">
                <Bar className="h-3 w-20 animate-pulse" />
                <Bar className="h-2.5 w-24 animate-pulse" />
              </div>
              <Bar className="h-8 w-52 animate-pulse" />
            </div>
            <div className="mt-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="grid grid-cols-8 gap-3 py-2">
                  <Bar className="col-span-1 h-3 animate-pulse" />
                  <Bar className="col-span-2 h-3 animate-pulse" />
                  <Bar className="col-span-1 h-3 animate-pulse" />
                  <Bar className="col-span-1 h-3 animate-pulse" />
                  <Bar className="col-span-1 h-3 animate-pulse" />
                  <Bar className="col-span-1 h-3 animate-pulse" />
                  <Bar className="col-span-1 h-3 animate-pulse" />
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="mt-8 flex items-center justify-between gap-2 border-t border-line pb-4 pt-5 text-[11px] tracking-wider text-muted">
          <span>BUILT BY GAVIN</span>
          <span>KEEP RUNNING</span>
        </footer>
      </main>
      <span className="sr-only" role="status">
        正在加载跑步数据…
      </span>
    </div>
  )
}
