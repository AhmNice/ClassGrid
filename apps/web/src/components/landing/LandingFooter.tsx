import BrandLogo from "./BrandLogo";
import Container from "./Container";
import { FOCUS_RING, NAV_LINKS } from "./shared";

const LandingFooter = () => (
  <footer className="border-t border-outline-variant">
    <Container className="flex flex-col gap-space-lg py-8 text-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-space-sm">
        <BrandLogo className="h-6 w-auto self-start opacity-80" />
        <p className="text-xs">Thoughtful tools for better school days.</p>
      </div>
      <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-space-xl gap-y-space-sm">
        {NAV_LINKS.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className={`rounded-sm transition-colors hover:text-on-surface motion-reduce:transition-none ${FOCUS_RING}`}
          >
            {label}
          </a>
        ))}
      </nav>
    </Container>
  </footer>
);

export default LandingFooter;
