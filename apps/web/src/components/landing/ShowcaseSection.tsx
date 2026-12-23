import { ArrowDownRight, ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";

const ShowcaseSection = () => (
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
                  ?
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
);

export default ShowcaseSection;
