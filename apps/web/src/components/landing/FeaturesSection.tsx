import { CalendarDays, Layers3, UsersRound } from "lucide-react";
import Container from "./Container";
import SectionHeading from "./SectionHeading";

const FEATURES = [
  {
    icon: Layers3,
    title: "Your whole school, organized",
    description:
      "Keep classes, subjects, rooms, and academic terms together in one clear workspace.",
  },
  {
    icon: CalendarDays,
    title: "Timetables that fit",
    description:
      "Build and refine schedules around your teachers, rooms, and the rhythm of your school day.",
  },
  {
    icon: UsersRound,
    title: "Made for the whole team",
    description:
      "Give school leaders and staff a shared place to coordinate the details that keep learning moving.",
  },
];

const FeaturesSection = () => (
  <section
    id="features"
    aria-labelledby="features-title"
    className="scroll-mt-16 border-t border-outline-variant py-16 sm:py-24"
  >
    <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
      <SectionHeading
        id="features-title"
        title="A better school day starts behind the scenes."
        description="The planning work is complex. Your tools shouldn’t make it harder."
      />
      <ul className="divide-y divide-outline-variant border-y border-outline-variant">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <li key={title} className="flex gap-space-lg py-space-xl">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary-container text-on-primary-container">
              <Icon size={19} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-on-surface">{title}</h3>
              <p className="mt-space-xs max-w-md text-sm leading-6 text-on-surface-variant">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

export default FeaturesSection;
