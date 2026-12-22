import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Layers3,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import { getClassGridLogo } from "../config/brandAssets";
import { useAuthStore } from "../store/auth.store";
import { useThemeStore } from "../store/theme.store";

const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI"];

const SAMPLE_LESSONS = [
  {
    time: "08:00",
    lessons: ["Mathematics", "English", "Biology", "History", "Physics"],
  },
  {
    time: "09:00",
    lessons: ["English", "Chemistry", "Mathematics", "Geography", "English"],
  },
  {
    time: "10:00",
    lessons: ["Biology", "Mathematics", "English", "Physics", "Chemistry"],
  },
];

const LandingPreview = () => (
  <div
    aria-label="Preview of a weekly school timetable"
    className="relative mx-auto w-full max-w-2xl"
  >
    <div className="absolute -inset-5 rounded-3xl bg-primary-container/50 blur-3xl" />
    <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-2xl shadow-primary/10">
      <div className="flex items-center justify-between border-b border-outline-variant px-space-lg py-space-md sm:px-space-xl">
        <div>
          <p className="text-sm font-semibold text-on-surface">
            Senior secondary
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Weekly timetable · Term 2
          </p>
        </div>
        <span className="inline-flex items-center gap-space-xs rounded-full bg-success-container px-space-md py-space-xs text-xs font-medium text-on-success-container">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Published
        </span>
      </div>
      <div className="overflow-x-auto p-space-md sm:p-space-lg">
        <div className="min-w-[34rem]">
          <div className="grid grid-cols-[4.25rem_repeat(5,minmax(0,1fr))] gap-1.5">
            <div />
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="pb-space-xs text-center font-mono text-[10px] font-medium tracking-wider text-on-surface-variant"
              >
                {day}
              </div>
            ))}
            {SAMPLE_LESSONS.map(({ time, lessons }, rowIndex) => (
              <div key={time} className="contents">
                <div className="flex items-center font-mono text-[10px] text-on-surface-variant">
                  {time}
                </div>
                {lessons.map((lesson, columnIndex) => (
                  <div
                    key={`${time}-${lesson}`}
                    className={[
                      "min-h-16 rounded-md border p-space-sm",
                      (rowIndex + columnIndex) % 4 === 0
                        ? "border-primary/20 bg-primary-container/60"
                        : (rowIndex + columnIndex) % 4 === 1
                          ? "border-outline-variant bg-surface-container-low"
                          : (rowIndex + columnIndex) % 4 === 2
                            ? "border-info/20 bg-info-container/60"
                            : "border-success/20 bg-success-container/60",
                    ].join(" ")}
                  >
                    <p className="text-[10px] font-semibold leading-tight text-on-surface sm:text-xs">
                      {lesson}
                    </p>
                    <p className="mt-1.5 text-[9px] text-on-surface-variant">
                      Room {String.fromCharCode(65 + columnIndex)}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-space-sm border-t border-outline-variant bg-surface-container-low px-space-lg py-space-md text-xs text-on-surface-variant">
        <Check size={14} className="text-success" aria-hidden="true" />
        <span>Conflicts checked before publishing</span>
      </div>
    </div>
    <div className="absolute -bottom-5 -left-2 hidden items-center gap-space-md rounded-lg border border-outline-variant bg-surface px-space-lg py-space-md shadow-lg sm:flex">
      <span className="grid h-9 w-9 place-items-center rounded-md bg-primary-container text-primary">
        <Sparkles size={18} aria-hidden="true" />
      </span>
      <span>
        <span className="block text-xs font-semibold text-on-surface">
          Ready to share
        </span>
        <span className="mt-0.5 block text-[11px] text-on-surface-variant">
          One timetable, everyone in sync
        </span>
      </span>
    </div>
  </div>
);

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

const RootIndex = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);
  const resolvedTheme = useThemeStore((s) => s.resolvedTheme);

  if (isAuthenticating) {
    return (
      <main
        role="status"
        aria-live="polite"
        className="flex min-h-dvh items-center justify-center bg-background px-space-lg"
      >
        <p className="text-sm text-on-surface-variant">
          Loading your workspace…
        </p>
      </main>
    );
  }

  if (isAuthenticated) return <Navigate to="/overview" replace />;

  return (
    <main
      tabIndex={0}
      className="scrollable-container h-dvh bg-background text-on-surface focus-visible:outline-none"
    >
      <div className="mx-auto max-w-7xl px-space-lg sm:px-space-xl lg:px-10">
        <header className="flex min-h-20 items-center justify-between gap-space-lg border-b border-outline-variant/70">
          <a
            href="#top"
            aria-label="ClassGrid home"
            className="shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src={getClassGridLogo(resolvedTheme)}
              alt="ClassGrid"
              className="h-8 w-auto"
            />
          </a>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-space-xl md:flex"
          >
            <a
              href="#features"
              className="rounded-sm text-sm text-on-surface-variant transition-colors hover:text-on-surface focus-visible:ring-2 focus-visible:ring-ring"
            >
              Features
            </a>
            <a
              href="#coming-soon"
              className="rounded-sm text-sm text-on-surface-variant transition-colors hover:text-on-surface focus-visible:ring-2 focus-visible:ring-ring"
            >
              What’s next
            </a>
          </nav>
          <div className="flex items-center gap-space-sm sm:gap-space-lg">
            <ThemeToggle />
            <Link
              to="/auth/login"
              className="inline-flex min-h-10 items-center gap-space-sm rounded-md bg-primary px-space-lg text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Sign in
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <section
          id="top"
          className="grid items-center gap-14 pb-20 pt-16 sm:pb-24 sm:pt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10 lg:pb-28 lg:pt-24"
        >
          <div className="max-w-xl">
            <div className="mb-space-xl inline-flex items-center gap-space-sm rounded-full border border-outline-variant bg-surface px-space-md py-space-sm text-xs font-medium text-on-surface-variant">
              <span className="h-2 w-2 rounded-full bg-primary-accent" />A
              calmer way to run your school day
            </div>
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-on-surface sm:text-5xl lg:text-6xl">
              Less time
              <br />
              untangling schedules.
              <br />
              <span className="text-primary-accent">More time to teach.</span>
            </h1>
            <p className="mt-space-xl max-w-lg text-base leading-7 text-on-surface-variant sm:text-lg sm:leading-8">
              ClassGrid brings your school’s classes, people, and timetables
              into one thoughtful workspace—so the moving parts finally move
              together.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-space-md">
              <Link
                to="/auth/login"
                className="inline-flex min-h-12 items-center gap-space-sm rounded-md bg-primary px-space-xl text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Open your workspace
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className="inline-flex min-h-12 items-center gap-space-sm rounded-md px-space-lg text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Explore ClassGrid
                <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
            <p className="mt-space-xl flex items-center gap-space-sm text-xs text-on-surface-variant">
              <Clock3 size={14} aria-hidden="true" />
              Multi-tenant school workspaces are coming soon.
            </p>
          </div>
          <LandingPreview />
        </section>

        <section
          id="features"
          className="border-t border-outline-variant/70 py-16 sm:py-20"
        >
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-accent">
              Everything in its place
            </p>
            <h2 className="mt-space-md text-3xl font-semibold tracking-tight text-on-surface sm:text-4xl">
              A better school day starts behind the scenes.
            </h2>
            <p className="mt-space-md leading-7 text-on-surface-variant">
              The planning work is complex. Your tools shouldn’t make it harder.
            </p>
          </div>
          <div className="mt-10 grid gap-space-lg md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-lg border border-outline-variant bg-surface p-space-xl"
              >
                <span className="grid h-10 w-10 place-items-center rounded-md bg-primary-container text-primary">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <h3 className="mt-space-lg text-base font-semibold text-on-surface">
                  {title}
                </h3>
                <p className="mt-space-sm text-sm leading-6 text-on-surface-variant">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="coming-soon"
          className="mb-16 flex flex-col gap-space-lg rounded-xl border border-outline-variant bg-surface-container-low p-6 sm:mb-20 sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full bg-info-container px-space-md py-space-xs text-xs font-medium text-on-info-container">
              Coming soon
            </span>
            <h2 className="mt-space-md text-2xl font-semibold tracking-tight text-on-surface">
              One platform. Many school communities.
            </h2>
            <p className="mt-space-sm text-sm leading-6 text-on-surface-variant">
              We’re building multi-tenant workspaces to make it simple for every
              school to have a secure home of its own.
            </p>
          </div>
          <Link
            to="/auth/login"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-space-sm rounded-md border border-outline-variant bg-surface px-space-lg text-sm font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sign in to ClassGrid
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </section>

        <footer className="flex flex-col gap-space-md border-t border-outline-variant/70 py-6 text-xs text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
          <img
            src={getClassGridLogo(resolvedTheme)}
            alt="ClassGrid"
            className="h-6 w-auto self-start opacity-80"
          />
          <p>Thoughtful tools for better school days.</p>
        </footer>
      </div>
    </main>
  );
};

export default RootIndex;
