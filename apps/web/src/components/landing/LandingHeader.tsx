import ThemeToggle from "../ThemeToggle";
import BrandLogo from "./BrandLogo";
import ButtonLink from "./ButtonLink";
import Container from "./Container";
import { FOCUS_RING, NAV_LINKS } from "./shared";

const LandingHeader = () => (
  <header className="sticky top-0 z-20 border-b border-outline-variant bg-background">
    <Container className="flex h-16 items-center justify-between gap-space-lg">
      <a href="#top" aria-label="ClassGrid home" className={`shrink-0 rounded-sm ${FOCUS_RING}`}>
        <BrandLogo />
      </a>

      <nav aria-label="Main navigation" className="hidden items-center gap-space-xl md:flex">
        {NAV_LINKS.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            className={`rounded-sm text-sm text-on-surface-variant transition-colors hover:text-on-surface motion-reduce:transition-none ${FOCUS_RING}`}
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="flex items-center gap-space-sm sm:gap-space-lg">
        <ThemeToggle />
        <ButtonLink to="/auth/login">Sign in</ButtonLink>
      </div>
    </Container>
  </header>
);

export default LandingHeader;
