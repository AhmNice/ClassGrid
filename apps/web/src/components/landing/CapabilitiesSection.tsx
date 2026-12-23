
import { ArrowRight } from "lucide-react";

const CapabilitiesSection = () => (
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
);

export default CapabilitiesSection;
