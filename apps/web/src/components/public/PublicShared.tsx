import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Clock3, Grid2X2, UsersRound } from "lucide-react";

export function PageMeta({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}) {
  useEffect(() => {
    document.title = `${title} | ClassGrid`;
    const setMeta = (selector: string, attribute: string, value: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement("meta");
        document.head.append(tag);
      }
      tag.setAttribute(attribute, value);
    };
    setMeta('meta[name="description"]', "content", description);
    setMeta('meta[property="og:title"]', "content", `${title} | ClassGrid`);
    setMeta('meta[property="og:description"]', "content", description);
    setMeta('meta[property="og:image"]', "content", `${window.location.origin}/logo_dark.jpg`);
    setMeta('meta[property="og:image:alt"]', "content", "ClassGrid school timetable planning");
    setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "content", `${title} | ClassGrid`);
    setMeta('meta[name="twitter:description"]', "content", description);
    setMeta('meta[name="twitter:image"]', "content", `${window.location.origin}/logo_dark.jpg`);
    setMeta('meta[name="keywords"]', "content", "school timetable, timetable planning, school scheduling, timetable generator, ClassGrid");
    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = `${window.location.origin}${path}`;
  }, [description, path, title]);
  return null;
}

type Lesson = { subject: string; teacher: string; room: string; tone: number };
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const periods = ["08:00", "09:00", "10:00", "11:00", "12:00"];
const lessons: Lesson[][] = [
  [
    { subject: "Mathematics", teacher: "A. Bello", room: "Room 2", tone: 0 },
    { subject: "English", teacher: "N. James", room: "Room 1", tone: 1 },
    { subject: "Biology", teacher: "K. Okafor", room: "Lab 1", tone: 2 },
    { subject: "History", teacher: "T. Musa", room: "Room 4", tone: 3 },
    { subject: "Physics", teacher: "I. Adeyemi", room: "Lab 2", tone: 0 },
  ],
  [
    { subject: "English", teacher: "N. James", room: "Room 1", tone: 1 },
    { subject: "Chemistry", teacher: "F. Yusuf", room: "Lab 2", tone: 2 },
    { subject: "Mathematics", teacher: "A. Bello", room: "Room 2", tone: 0 },
    { subject: "Geography", teacher: "S. Eze", room: "Room 3", tone: 3 },
    { subject: "English", teacher: "N. James", room: "Room 1", tone: 1 },
  ],
  [
    { subject: "Biology", teacher: "K. Okafor", room: "Lab 1", tone: 2 },
    { subject: "Mathematics", teacher: "A. Bello", room: "Room 2", tone: 0 },
    { subject: "English", teacher: "N. James", room: "Room 1", tone: 1 },
    { subject: "Physics", teacher: "I. Adeyemi", room: "Lab 2", tone: 0 },
    { subject: "Chemistry", teacher: "F. Yusuf", room: "Lab 2", tone: 2 },
  ],
  [
    { subject: "Physics", teacher: "I. Adeyemi", room: "Lab 2", tone: 0 },
    { subject: "Biology", teacher: "K. Okafor", room: "Lab 1", tone: 2 },
    { subject: "Chemistry", teacher: "F. Yusuf", room: "Lab 2", tone: 2 },
    { subject: "Mathematics", teacher: "A. Bello", room: "Room 2", tone: 0 },
    { subject: "History", teacher: "T. Musa", room: "Room 4", tone: 3 },
  ],
  [
    { subject: "Geography", teacher: "S. Eze", room: "Room 3", tone: 3 },
    { subject: "History", teacher: "T. Musa", room: "Room 4", tone: 3 },
    { subject: "Physics", teacher: "I. Adeyemi", room: "Lab 2", tone: 0 },
    { subject: "English", teacher: "N. James", room: "Room 1", tone: 1 },
    { subject: "Biology", teacher: "K. Okafor", room: "Lab 1", tone: 2 },
  ],
];

export function TimetablePreview({ compact = false }: { compact?: boolean }) {
  return (
    <figure className={`public-timetable${compact ? " is-compact" : ""}`}>
      <div className="public-table-top">
        <div>
          <span className="public-kicker">ILLUSTRATIVE SAMPLE</span>
          <h2>Senior Secondary · Year 10</h2>
          <p>Weekly timetable · Term 2</p>
        </div>
        <span className="public-draft">
          <i /> Draft
        </span>
      </div>
      <div
        className="public-grid-scroll"
        role="region"
        aria-label="Illustrative weekly timetable"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Period</th>
              {days.map((day) => (
                <th key={day} scope="col">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.map((period, row) => (
              <tr key={period}>
                <th scope="row">
                  <Clock3 size={13} />
                  {period}
                </th>
                {days.map((day, col) => {
                  const item = lessons[row][col];
                  return (
                    <td key={day}>
                      <div className={`public-lesson tone-${item.tone}`}>
                        <strong>{item.subject}</strong>
                        <span>{item.teacher}</span>
                        <small>{item.room}</small>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        <span>
          <Grid2X2 size={14} /> Sample timetable for demonstration purposes
        </span>
        <span>
          <UsersRound size={14} /> Sample classes, teachers and rooms
        </span>
      </figcaption>
    </figure>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="public-page-intro">
      <span className="public-kicker">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="public-cta-band">
      <div>
        <span className="public-kicker">SEE CLASSGRID IN CONTEXT</span>
        <h2>Let’s talk through your timetable workflow.</h2>
        <p>
          Get in touch to arrange a product demonstration with the ClassGrid
          team.
        </p>
      </div>
      <Link className="public-button public-button-light" to="/contact">
        Contact the team <ArrowRight size={17} />
      </Link>
    </section>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="public-check-list">
      {items.map((item) => (
        <li key={item}>
          <Check size={17} />
          {item}
        </li>
      ))}
    </ul>
  );
}
