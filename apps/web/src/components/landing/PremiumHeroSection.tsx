import { ArrowDownRight, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
const ProductPreview = () => (
  <figure className="cg-hero-screenshot">
    <img src="/images/img.png" width="1918" height="824" fetchPriority="high" decoding="async" alt="ClassGrid timetable interface showing weekday and Friday schedules, lesson periods, breaks, subjects and teachers." />
  </figure>
);

const HeroSection = () => (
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
);

export default HeroSection;
