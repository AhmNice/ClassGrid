import ButtonLink from "./ButtonLink";
import Container from "./Container";
import TimetablePreview from "./TimetablePreview";
import { FOCUS_RING } from "./shared";

const HeroSection = () => (
  <section id="top" className="relative scroll-mt-16">
    <div aria-hidden="true" className="landing-grid pointer-events-none absolute inset-0" />
    <Container className="relative grid items-center gap-12 pb-20 pt-14 sm:pb-24 sm:pt-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 lg:pb-28 lg:pt-24">
      <div className="max-w-xl">
        <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-on-surface sm:text-5xl lg:text-6xl">
          Less time untangling schedules.{" "}
          <span className="text-on-surface-variant">More time to teach.</span>
        </h1>
        <p className="mt-space-xl max-w-lg text-base leading-7 text-on-surface-variant sm:text-lg sm:leading-8">
          ClassGrid brings your school’s classes, people, and timetables into one
          workspace, so the moving parts finally move together.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-space-md">
          <ButtonLink to="/auth/login" size="lg">
            Open your workspace
          </ButtonLink>
          <ButtonLink href="#how-it-works" variant="ghost" size="lg">
            See how it works
          </ButtonLink>
        </div>
        <p className="mt-space-xl text-sm text-on-surface-variant">
          Multi-tenant school workspaces are{" "}
          <a
            href="#coming-soon"
            className={`rounded-sm underline underline-offset-4 hover:text-on-surface ${FOCUS_RING}`}
          >
            coming soon
          </a>
          .
        </p>
      </div>
      <TimetablePreview />
    </Container>
  </section>
);

export default HeroSection;
