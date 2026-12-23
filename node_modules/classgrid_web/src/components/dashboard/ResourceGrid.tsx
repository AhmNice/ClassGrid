import { ArrowRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

export type Resource = { label: string; count: number; icon: LucideIcon; to: string };

const ResourceGrid = ({ resources }: { resources: Resource[] }) => (
  <section aria-labelledby="resources-heading">
    <div className="mb-3">
      <h2 id="resources-heading" className="text-sm font-semibold text-foreground">School resources</h2>
      <p className="mt-1 text-xs text-muted">Your scheduling data at a glance.</p>
    </div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {resources.map(({ label, count, icon: Icon, to }) => (
        <Link key={label} to={to} className="group flex items-center justify-between gap-3 border border-border bg-surface p-4 transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center bg-surface-container text-muted"><Icon size={17} aria-hidden="true" /></span>
            <span>
              <span className="block text-xs text-muted">{label}</span>
              <span className="num mt-0.5 block text-xl font-semibold text-foreground">{count}</span>
            </span>
          </span>
          <ArrowRight size={15} className="text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      ))}
    </div>
  </section>
);

export default ResourceGrid;
