import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import SectionHeading from "./SectionHeading";

const ACTIONS = [
  { to: "/timetables", title: "Manage timetables", description: "Review, publish or update a school schedule." },
  { to: "/generator", title: "Generate a timetable", description: "Build a schedule from your school’s assignments." },
  { to: "/assignments", title: "Review assignments", description: "Check teacher and subject allocations." },
  { to: "/sessions", title: "Manage sessions & terms", description: "Update the academic calendar and active term." },
];

const QuickActions = () => (
  <section aria-labelledby="quick-actions-heading">
    <SectionHeading id="quick-actions-heading" title="Quick actions" description="Go straight to common scheduling work." />
    <div className="divide-y divide-border">
      {ACTIONS.map(({ to, title, description }) => (
        <Link key={to} to={to} className="group flex items-center justify-between gap-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span>
            <span className="block text-sm font-medium text-foreground">{title}</span>
            <span className="mt-1 block text-xs text-muted">{description}</span>
          </span>
          <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
        </Link>
      ))}
    </div>
  </section>
);

export default QuickActions;
