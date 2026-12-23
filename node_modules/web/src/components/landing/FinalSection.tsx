
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const FinalSection = () => (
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
);

export default FinalSection;
