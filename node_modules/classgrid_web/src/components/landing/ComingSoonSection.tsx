import ButtonLink from "./ButtonLink";
import Container from "./Container";

const ComingSoonSection = () => (
  <section id="coming-soon" aria-labelledby="coming-soon-title" className="scroll-mt-16 py-16 sm:py-24">
    <Container>
      <div className="flex flex-col gap-space-xl rounded-xl border border-outline-variant bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full bg-info-container px-space-md py-space-xs text-xs font-medium text-on-info-container">
            Coming soon
          </span>
          <h2
            id="coming-soon-title"
            className="mt-space-md text-balance text-2xl font-semibold tracking-tight text-on-surface"
          >
            One platform. Many school communities.
          </h2>
          <p className="mt-space-sm text-sm leading-6 text-on-surface-variant">
            We’re building multi-tenant workspaces to make it simple for every school to
            have a secure home of its own.
          </p>
        </div>
        <ButtonLink to="/auth/login" className="shrink-0">
          Sign in to ClassGrid
        </ButtonLink>
      </div>
    </Container>
  </section>
);

export default ComingSoonSection;
