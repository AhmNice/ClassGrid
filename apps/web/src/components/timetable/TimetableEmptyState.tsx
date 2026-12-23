import { CalendarSearch } from "lucide-react";
import type { ReactNode } from "react";

type Props = { title: string; description: string; children?: ReactNode };

const TimetableEmptyState = ({ title, description, children }: Props) => (
  <div role="status" className="flex flex-col items-center rounded-xl border border-dashed border-outline-variant p-space-xl text-center">
    <CalendarSearch size={24} aria-hidden="true" className="text-on-surface-variant" />
    <p className="mt-space-md font-medium text-on-surface">{title}</p>
    <p className="mt-space-xs max-w-md text-sm text-on-surface-variant">{description}</p>
    {children && <div className="mt-space-lg">{children}</div>}
  </div>
);

export default TimetableEmptyState;
