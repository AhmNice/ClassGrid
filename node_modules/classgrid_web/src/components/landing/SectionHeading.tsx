interface SectionHeadingProps {
  id?: string;
  title: string;
  description?: string;
  className?: string;
}

const SectionHeading = ({ id, title, description, className = "" }: SectionHeadingProps) => (
  <div className={`max-w-xl ${className}`}>
    <h2
      id={id}
      className="text-balance text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl"
    >
      {title}
    </h2>
    {description && (
      <p className="mt-space-md text-base leading-7 text-on-surface-variant">{description}</p>
    )}
  </div>
);

export default SectionHeading;
