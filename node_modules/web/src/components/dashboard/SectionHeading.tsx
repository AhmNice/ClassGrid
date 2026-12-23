type Props = { id: string; title: string; description: string };

const SectionHeading = ({ id, title, description }: Props) => (
  <div className="border-b border-border pb-3">
    <h2 id={id} className="text-sm font-semibold text-foreground">{title}</h2>
    <p className="mt-1 text-xs text-muted">{description}</p>
  </div>
);

export default SectionHeading;
