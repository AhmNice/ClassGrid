const ClassViewSkeleton = () => (
  <div role="status" className="flex flex-col gap-space-md" aria-busy="true">
    <div className="h-56 animate-pulse rounded-md bg-surface-container motion-reduce:animate-none" />
    <div className="h-32 animate-pulse rounded-md bg-surface-container motion-reduce:animate-none" />
    <span className="sr-only">Loading periods…</span>
  </div>
);

export default ClassViewSkeleton;
