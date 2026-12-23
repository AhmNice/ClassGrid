
const WorkflowSection = () => (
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
);

export default WorkflowSection;
