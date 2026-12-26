import { ArrowDown, ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import {
  CtaBand,
  PageMeta,
  TimetablePreview,
} from "../../components/public/PublicShared";
import { features } from "./PublicData";

export function HomePage() {
  return (
    <>
      <PageMeta
        title="School timetable planning, made clearer"
        description="Plan, generate, review and export school timetables with ClassGrid, a structured timetable management workspace."
        path="/"
      />
      <section className="public-hero">
        <div className="public-hero-copy">
          <span className="public-kicker">
            A CLEARER WAY TO PLAN THE SCHOOL DAY
          </span>
          <h1>
            Make every period <em>fit.</em>
          </h1>
          <p>
            Bring classes, teachers, rooms and lesson periods into one
            structured timetable workspace.
          </p>
          <div className="public-actions">
            <Link className="public-button" to="/demo">
              Explore the product <ArrowRight size={17} />
            </Link>
            <Link className="public-text-link" to="/features">
              Explore features <ArrowDown size={16} />
            </Link>
          </div>
          <p className="public-hero-note">
            <Check size={15} /> Built around the real details of school
            scheduling
          </p>
        </div>
        <div className="public-hero-visual">
          <img
            src="/images/img.png"
            alt="ClassGrid application preview showing a weekly timetable with class periods and lesson details"
          />
          <span>CLASSGRID · TIMETABLE WORKSPACE</span>
        </div>
      </section>
      <section className="public-benefits public-section">
        <div className="public-section-head">
          <span className="public-kicker">WHY CLASSGRID</span>
          <h2>Less guesswork across the week.</h2>
          <p>
            A timetable connects many moving parts. ClassGrid gives the planning
            team a shared place to organize and review them.
          </p>
        </div>
        <div className="public-benefit-grid">
          {[
            [
              "01",
              "Simpler timetable creation",
              "Generate a working timetable from the academic information and teaching assignments you have configured.",
            ],
            [
              "02",
              "A clearer scheduling view",
              "See lessons arranged across days and periods, with class and master views for different planning needs.",
            ],
            [
              "03",
              "Conflicts surfaced for review",
              "Validate arrangements and focus on scheduling issues before a timetable is finalized.",
            ],
            [
              "04",
              "One place to manage the plan",
              "Keep academic structure, assignments, timetable versions and exports together in the school workspace.",
            ],
          ].map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="public-feature-preview">
        <div>
          <span className="public-kicker">BUILT FOR THE DETAILS</span>
          <h2>From teaching assignments to a usable weekly plan.</h2>
          <p>
            ClassGrid brings timetable generation, editing, validation and
            export into a clear workflow.
          </p>
          <Link className="public-text-link" to="/features">
            See all features <ArrowRight size={16} />
          </Link>
        </div>
        <ul>
          {features.slice(0, 4).map(({ icon: Icon, title }) => (
            <li key={title}>
              <Icon size={18} />
              {title}
              <ArrowRight size={16} />
            </li>
          ))}
        </ul>
      </section>
      <section className="public-preview-section">
        <div className="public-section-head">
          <span className="public-kicker">A WEEK AT A GLANCE</span>
          <h2>See how the schedule comes together.</h2>
          <p>
            Explore an illustrative timetable using sample classes, teachers and
            rooms.
          </p>
        </div>
        <TimetablePreview compact />
        <p className="public-illustrative">
          All timetable details shown are sample data for demonstration.
        </p>
      </section>
      <section className="public-steps">
        <div>
          <span className="public-kicker">HOW IT WORKS</span>
          <h2>A practical path from setup to schedule.</h2>
        </div>
        <ol>
          {[
            [
              "01",
              "Configure the timetable",
              "Set up classes, subjects, teachers, rooms and periods.",
            ],
            [
              "02",
              "Generate a draft",
              "Use the generator to place lessons within the configured schedule.",
            ],
            [
              "03",
              "Review and adjust",
              "Inspect the timetable, validate it and edit placements as needed.",
            ],
            [
              "04",
              "Export the result",
              "Export timetable views as PDFs for your school’s distribution process.",
            ],
          ].map(([number, title, description]) => (
            <li key={number}>
              <span>{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <CtaBand />
    </>
  );
}
