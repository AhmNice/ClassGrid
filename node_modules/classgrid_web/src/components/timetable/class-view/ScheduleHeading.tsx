interface ScheduleHeadingProps {
  title: string;
  subtitle: string;
}

const ScheduleHeading = ({ title, subtitle }: ScheduleHeadingProps) => (
  <header>
    <h2 className="text-sm font-semibold text-on-surface">{title}</h2>
    <p className="text-xs text-on-surface-variant">{subtitle}</p>
  </header>
);

export default ScheduleHeading;
