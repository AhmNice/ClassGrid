import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowRight, Check, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import "./premium-landing.css";

const Brand = () => (
  <span className="cg-brand">
    <span className="cg-mark" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
    <span>classgrid</span>
  </span>
);

const ProductPreview = () => (
  <figure className="cg-hero-screenshot">
    <img
      src="/images/img.png"
      width="1918"
      height="824"
      fetchPriority="high"
      decoding="async"
      alt="ClassGrid timetable interface showing weekday and Friday schedules, lesson periods, breaks, subjects and teachers."
    />
  </figure>
);
const PremiumLanding = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".cg-reveal");
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      nodes.forEach((node) => node.classList.add("cg-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("cg-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="cg-page" id="top">
      <a className="cg-skip" href="#main-content">
        Skip to content
      </a>
      <header className="cg-header">
        <div className="cg-header-inner">
          <a href="#top" aria-label="ClassGrid home">
            <Brand />
          </a>
          <nav
            className={menuOpen ? "cg-nav cg-nav-open" : "cg-nav"}
            aria-label="Main navigation"
          >
            <a href="#approach" onClick={() => setMenuOpen(false)}>
              Approach
            </a>
            <a href="#capabilities" onClick={() => setMenuOpen(false)}>
              Platform
            </a>
            <a href="#workflow" onClick={() => setMenuOpen(false)}>
              How it works
            </a>
          </nav>
          <div className="cg-header-actions">
            <Link className="cg-login" to="/auth/login">
              Sign in
            </Link>
            <Link className="cg-header-cta" to="/auth/login">
              Enter workspace <ArrowRight size={15} />
            </Link>
          </div>
          <button
            type="button"
            className="cg-menu-button"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <div id="main-content">
        <section className="cg-hero">
          <div className="cg-hero-grid" aria-hidden="true" />
          <div className="cg-hero-copy cg-reveal">
            <p className="cg-kicker">
              <span className="cg-kicker-mark">01</span> STRUCTURE FOR THE
              SCHOOL DAY
            </p>
            <h1>
              Make room
              <br />
              for <em>learning.</em>
            </h1>
            <p className="cg-hero-deck">
              ClassGrid brings the people, periods and moving parts of school
              timetabling into one considered workspace.
            </p>
            <div className="cg-hero-actions">
              <Link to="/auth/login" className="cg-button-primary">
                Open your workspace <ArrowRight size={16} />
              </Link>
              <a href="#approach" className="cg-text-link">
                See how it works <ArrowDownRight size={16} />
              </a>
            </div>
            <p className="cg-hero-note">
              <span className="cg-live-dot" /> Built for the people who keep
              school in sync
            </p>
          </div>
          <div className="cg-hero-product cg-reveal">
            <div className="cg-product-index">
              <span>CLASSGRID / PLANNING SUITE</span>
              <span>01 — 04</span>
            </div>
            <ProductPreview />
            <div className="cg-product-caption">
              <span>A clearer view of the whole week.</span>
              <span>INTERFACE STUDY / 01</span>
            </div>
          </div>
        </section>

        <section className="cg-complexity" id="approach">
          <div className="cg-section-inner cg-complexity-grid">
            <div className="cg-reveal">
              <p className="cg-kicker cg-kicker-light">
                <span className="cg-kicker-mark">02</span> THE WORK BEHIND THE
                WEEK
              </p>
              <h2>
                A timetable is
                <br />a thousand
                <br />
                <em>decisions.</em>
              </h2>
            </div>
            <div className="cg-complexity-copy cg-reveal">
              <p className="cg-large-copy">
                Classes need the right subjects. Teachers have their own
                availability. Rooms, periods and school rules all have to line
                up.
              </p>
              <p>
                When the details live in separate places, every change ripples
                through the day. ClassGrid gives academic teams one structured
                place to plan, check and refine the whole picture.
              </p>
              <div className="cg-rule-list">
                <div>
                  <span>01</span>
                  <b>People and availability</b>
                  <span>Teachers · workload · free periods</span>
                </div>
                <div>
                  <span>02</span>
                  <b>Classes and curriculum</b>
                  <span>Levels · arms · subjects · tracks</span>
                </div>
                <div>
                  <span>03</span>
                  <b>Time and space</b>
                  <span>Lesson periods · rooms · school days</span>
                </div>
              </div>
            </div>
          </div>
          <div className="cg-orbit" aria-hidden="true">
            <span>PEOPLE</span>
            <span>PERIODS</span>
            <span>ROOMS</span>
            <span>CLASSES</span>
            <b>
              ONE
              <br />
              SCHOOL
              <br />
              DAY
            </b>
          </div>
        </section>

        <section className="cg-capabilities" id="capabilities">
          <div className="cg-section-inner">
            <div className="cg-cap-head cg-reveal">
              <p className="cg-kicker">
                <span className="cg-kicker-mark">03</span> ONE CONNECTED SYSTEM
              </p>
              <h2>
                From school structure
                <br />
                to a schedule that holds.
              </h2>
              <p>
                Organize the academic foundations first. Then bring them
                together in a timetable your team can inspect and improve.
              </p>
            </div>
            <div className="cg-cap-layout">
              <div className="cg-cap-stamp cg-reveal">
                <span className="cg-stamp-ring">CG / 26</span>
                <p>Clarity at every layer of the school day.</p>
              </div>
              <div className="cg-cap-list cg-reveal">
                <article>
                  <span className="cg-cap-number">01</span>
                  <div>
                    <h3>Build the academic picture</h3>
                    <p>
                      Keep sessions, terms, classes, subjects, rooms and
                      teachers organized in the same school workspace.
                    </p>
                  </div>
                  <span className="cg-cap-arrow">
                    <ArrowRight size={18} />
                  </span>
                </article>
                <article>
                  <span className="cg-cap-number">02</span>
                  <div>
                    <h3>Make assignments visible</h3>
                    <p>
                      Coordinate which teachers teach which subjects to each
                      class, with workload and availability in view.
                    </p>
                  </div>
                  <span className="cg-cap-arrow">
                    <ArrowRight size={18} />
                  </span>
                </article>
                <article>
                  <span className="cg-cap-number">03</span>
                  <div>
                    <h3>Generate, review, refine</h3>
                    <p>
                      Use the timetable generator, review conflicts and edit the
                      resulting schedule before it is shared.
                    </p>
                  </div>
                  <span className="cg-cap-arrow">
                    <ArrowRight size={18} />
                  </span>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section className="cg-workflow" id="workflow">
          <div className="cg-section-inner">
            <div className="cg-workflow-head cg-reveal">
              <p className="cg-kicker cg-kicker-light">
                <span className="cg-kicker-mark">04</span> A MORE ORDERED
                PROCESS
              </p>
              <h2>
                Good timetables
                <br />
                begin before the grid.
              </h2>
              <p>
                ClassGrid gives each stage a place, so teams can move from setup
                to review with fewer loose ends.
              </p>
            </div>
            <ol className="cg-steps">
              <li className="cg-reveal">
                <span className="cg-step-index">
                  01 <i />
                </span>
                <h3>Configure</h3>
                <p>
                  Set the school’s terms, working days, classes, subjects and
                  periods.
                </p>
              </li>
              <li className="cg-reveal">
                <span className="cg-step-index">
                  02 <i />
                </span>
                <h3>Connect</h3>
                <p>
                  Bring teachers, rooms, subject assignments and availability
                  together.
                </p>
              </li>
              <li className="cg-reveal">
                <span className="cg-step-index">
                  03 <i />
                </span>
                <h3>Generate</h3>
                <p>
                  Queue a timetable generation job from the school’s current
                  planning inputs.
                </p>
              </li>
              <li className="cg-reveal">
                <span className="cg-step-index">
                  04 <i />
                </span>
                <h3>Review</h3>
                <p>
                  Inspect the timetable, resolve conflicts and publish when it
                  is ready.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section className="cg-showcase">
          <div className="cg-section-inner cg-showcase-layout">
            <div className="cg-showcase-copy cg-reveal">
              <p className="cg-kicker">
                <span className="cg-kicker-mark">05</span> DESIGNED FOR REAL
                SCHOOL WORK
              </p>
              <h2>
                Details stay connected.
                <br />
                <em>Decisions stay clear.</em>
              </h2>
              <p>
                Move between the school’s academic setup and the timetable
                itself without losing the context behind each lesson.
              </p>
              <div className="cg-showcase-points">
                <p>
                  <Check size={16} /> School-scoped academic data
                </p>
                <p>
                  <Check size={16} /> Availability and scheduling constraints
                </p>
                <p>
                  <Check size={16} /> Draft, review and publish workflow
                </p>
              </div>
              <Link to="/auth/login" className="cg-text-link">
                Explore your workspace <ArrowRight size={16} />
              </Link>
            </div>
            <div className="cg-showcase-visual cg-reveal">
              <div className="cg-showcase-top">
                <span>PLANNING / OVERVIEW</span>
                <span>LIVE WORKSPACE</span>
              </div>
              <div className="cg-mini-heading">
                <span className="cg-mini-icon" aria-hidden="true">
                  ✳
                </span>
                <div>
                  <small>GENERATION INPUTS</small>
                  <b>Ready to organize</b>
                </div>
                <span className="cg-mini-status">Configured</span>
              </div>
              <div className="cg-mini-flow">
                <div>
                  <span>01</span>
                  <b>Academic structure</b>
                  <small>Sessions, terms, classes</small>
                </div>
                <i />
                <div>
                  <span>02</span>
                  <b>Teaching assignments</b>
                  <small>Teachers, subjects, rooms</small>
                </div>
                <i />
                <div>
                  <span>03</span>
                  <b>Schedule review</b>
                  <small>Conflicts and adjustments</small>
                </div>
              </div>
              <div className="cg-mini-footer">
                <span>
                  <i /> Workspace inputs in view
                </span>
                <span>ClassGrid</span>
              </div>
            </div>
          </div>
        </section>

        <section className="cg-reassurance">
          <div className="cg-section-inner cg-reassurance-inner cg-reveal">
            <span className="cg-reassurance-mark" aria-hidden="true">
              “
            </span>
            <div>
              <p className="cg-kicker">
                <span className="cg-kicker-mark">06</span> BUILT AROUND THE
                SCHOOL
              </p>
              <h2>
                Clear structure.
                <br />
                Your school stays in control.
              </h2>
              <p>
                ClassGrid organizes academic planning around each authenticated
                school workspace. Your team can manage its own classes, people,
                assignments and timetables.
              </p>
            </div>
            <div className="cg-reassurance-side">
              <span>NO CUSTOMER CLAIMS</span>
              <p>See the product directly in your workspace.</p>
              <Link to="/auth/login" className="cg-text-link">
                Sign in to ClassGrid <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section className="cg-final">
          <div className="cg-section-inner cg-final-inner cg-reveal">
            <p className="cg-kicker cg-kicker-light">
              <span className="cg-kicker-mark">07</span> PUT THE DAY IN ORDER
            </p>
            <h2>
              Make the whole week
              <br />
              <em>make sense.</em>
            </h2>
            <p>
              Bring your school’s academic planning into one considered
              workspace.
            </p>
            <Link to="/auth/login" className="cg-button-light">
              Enter ClassGrid <ArrowRight size={16} />
            </Link>
            <span className="cg-final-index">
              CLASSGRID / SCHOOL PLANNING PLATFORM
            </span>
          </div>
        </section>
      </div>

      <footer className="cg-footer">
        <div className="cg-section-inner cg-footer-inner">
          <a href="#top" aria-label="ClassGrid home">
            <Brand />
          </a>
          <p>Thoughtful structure for the school day.</p>
          <nav aria-label="Footer navigation">
            <a href="#approach">Approach</a>
            <a href="#capabilities">Platform</a>
            <a href="#workflow">How it works</a>
            <Link to="/auth/login">Sign in</Link>
          </nav>
          <span>© {new Date().getFullYear()} ClassGrid</span>
        </div>
      </footer>
    </main>
  );
};

export default PremiumLanding;
