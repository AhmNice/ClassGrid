import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const ReassuranceSection = () => (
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
);

export default ReassuranceSection;
