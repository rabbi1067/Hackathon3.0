export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="saas-card p-5">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton mt-3 h-8 w-20" />
            <div className="skeleton mt-2 h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="skeleton h-64 lg:col-span-8" />
        <div className="skeleton h-64 lg:col-span-4" />
      </div>
    </div>
  );
}
