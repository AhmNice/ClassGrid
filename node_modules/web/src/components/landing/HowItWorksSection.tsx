import Container from "./Container";
import SectionHeading from "./SectionHeading";

const STEPS = [
  {
    title: "Set up your school",
    description: "Add your classes, subjects, rooms, and terms once.",
  },
  {
    title: "Build the timetable",
    description:
      "Place lessons around teachers and rooms. ClassGrid flags clashes as you work.",
  },
  {
    title: "Publish for everyone",
    description: "Share one timetable so staff and leaders see the same schedule.",
  },
];

const HowItWorksSection = () => (
  <section
    id="how-it-works"
    aria-labelledby="how-it-works-title"
    className="scroll-mt-16 border-t border-outline-variant bg-surface-container-low py-16 sm:py-24"
  >
    <Container>
      <SectionHeading id="how-it-works-title" title="From setup to published in three steps." />
      <ol className="mt-12 grid gap-space-xl md:grid-cols-3">
        {STEPS.map(({ title, description }, index) => (
          <li key={title} className="border-t border-outline-variant pt-space-lg">
            <span className="grid h-7 w-7 place-items-center rounded-full border border-outline-variant bg-surface text-xs font-medium tabular-nums text-on-surface">
              {index + 1}
            </span>
            <h3 className="mt-space-lg text-base font-semibold text-on-surface">{title}</h3>
            <p className="mt-space-xs text-sm leading-6 text-on-surface-variant">{description}</p>
          </li>
        ))}
      </ol>
    </Container>
  </section>
);

export default HowItWorksSection;
