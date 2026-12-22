import { Link } from "react-router-dom";

const MissingTimetable = () => (
  <section className="flex flex-col gap-space-md">
    <div className="flex flex-col items-center justify-center gap-space-md rounded-sm border border-dashed border-outline-variant p-space-xl text-center">
      <p className="text-sm text-on-surface-variant">
        Pick a timetable to edit first.
      </p>
      <Link
        to="/timetables"
        className="inline-flex items-center rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Go to timetables
      </Link>
    </div>
  </section>
);

export default MissingTimetable;
