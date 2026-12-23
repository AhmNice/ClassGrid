import { ArrowRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";

const BUTTON =
  "inline-flex h-9 items-center gap-2 rounded-control px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const DashboardHeader = () => (
  <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div>
      <p className="text-xs font-semibold tracking-[0.12em] text-primary-accent uppercase">School operations</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-[1.75rem]">Academic overview</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted">Your current academic cycle and the work that keeps scheduling on track.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <Link to="/timetables" className={`${BUTTON} border border-border-strong bg-surface text-foreground hover:bg-surface-container`}>
        View timetables <ArrowRight size={15} aria-hidden="true" />
      </Link>
      <Link to="/generator" className={`${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`}>
        <Plus size={15} aria-hidden="true" /> Generate timetable
      </Link>
    </div>
  </header>
);

export default DashboardHeader;
