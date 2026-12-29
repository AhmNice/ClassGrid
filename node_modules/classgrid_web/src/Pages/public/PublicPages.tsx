import { useState, type FormEvent, type ReactNode } from "react";
import api from "../../lib/axios";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import {
  CtaBand,
  PageIntro,
  PageMeta,
  TimetablePreview,
} from "../../components/public/PublicShared";

import { features } from "./PublicData";

export function FeaturesPage() {
  return (
    <>
      <PageMeta
        title="Timetable management features"
        description="Explore ClassGrid’s timetable generation, resource allocation, editing, conflict validation, timetable views and PDF export."
        path="/features"
      />
      <div className="public-page-wrap">
        <PageIntro
          eyebrow="THE CLASSGRID WORKSPACE"
          title="The tools behind a well-planned week."
          description="ClassGrid connects the information and review steps involved in building and managing a school timetable."
        />
        <div className="public-feature-list">
          {features.map(({ icon: Icon, title, text }, index) => (
            <article key={title}>
              <span className="public-feature-icon">
                <Icon size={22} />
              </span>
              <span className="public-feature-number">0{index + 1}</span>
              <div>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="public-feature-callout">
          <ClipboardCheck size={24} />
          <div>
            <h2>Review remains part of the process.</h2>
            <p>
              Generated schedules can be reviewed, validated and edited before
              the school finalizes its timetable.
            </p>
          </div>
        </div>
        <CtaBand />
      </div>
    </>
  );
}

export function DemoPage() {
  return (
    <>
      <PageMeta
        title="Product demo"
        description="Explore an illustrative ClassGrid weekly timetable with sample classes, subjects, teachers and periods."
        path="/demo"
      />
      <div className="public-page-wrap">
        <PageIntro
          eyebrow="PRODUCT DEMO"
          title="A closer look at the weekly schedule."
          description="Explore a sample timetable view and see how lessons can be organized across the school week."
        />
        <div className="public-demo-note">
          <span>
            <i /> Illustrative sample
          </span>
          <p>
            This locally displayed preview uses sample class, subject, teacher
            and room data. It is not connected to a school workspace or
            production database.
          </p>
        </div>
        <TimetablePreview />
        <div className="public-demo-details">
          <article>
            <h2>What you’re seeing</h2>
            <p>
              A weekly arrangement of periods with a subject, teacher and room
              shown in each lesson cell.
            </p>
          </article>
          <article>
            <h2>What happens in ClassGrid</h2>
            <p>
              School teams configure their timetable information, generate a
              draft, review and edit it, then export timetable views as PDFs.
            </p>
          </article>
        </div>
        <CtaBand />
      </div>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <PageMeta
        title="About ClassGrid"
        description="Learn about ClassGrid’s approach to organizing school timetable planning and management."
        path="/about"
      />
      <div className="public-page-wrap">
        <PageIntro
          eyebrow="ABOUT CLASSGRID"
          title="A more organized way to plan the school day."
          description="ClassGrid is a timetable management application for schools that need to bring academic structure, teaching assignments and schedule planning together."
        />
        <section className="public-about-block">
          <div>
            <span className="public-kicker">THE CHALLENGE</span>
            <h2>Many details have to line up.</h2>
          </div>
          <p>
            Classes need their subjects and periods. Teachers have assignments
            and availability. Rooms and timetable rules also shape what can fit.
            When those details are difficult to review together, planning
            changes take more coordination.
          </p>
        </section>
        <section className="public-about-block">
          <div>
            <span className="public-kicker">OUR APPROACH</span>
            <h2>Keep the timetable work connected.</h2>
          </div>
          <p>
            ClassGrid gives a school team a structured workspace to configure
            academic information, allocate teaching resources, generate and edit
            schedules, check for conflicts and export timetable views.
          </p>
        </section>
        <section className="public-vision">
          <span className="public-kicker">OUR VISION</span>
          <h2>Make timetable management more organized and efficient.</h2>
          <p>
            We want the people responsible for the school week to have a clearer
            process for planning it, checking it and sharing the finished
            schedule.
          </p>
        </section>
        <CtaBand />
      </div>
    </>
  );
}

export function ContactPage() {
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    setStatus("sending");
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      await api.post("/contact", payload);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }
  return (
    <>
      <PageMeta
        title="Contact ClassGrid"
        description="Contact the ClassGrid team to ask a question or arrange a product demonstration."
        path="/contact"
      />
      <div className="public-page-wrap">
        <PageIntro
          eyebrow="CONTACT"
          title="Start a conversation about your timetable."
          description="Tell us what you would like to learn about ClassGrid. Send an enquiry or request a product demonstration."
        />
        <div className="public-contact-grid">
          <aside>
            <span className="public-kicker">GET IN TOUCH</span>
            <h2>Ask a question or request a demo.</h2>
            <p>
              Share a little about your school and what you are looking to
              understand. We will get back to you using the email address you
              provide.
            </p>
            <div className="public-contact-status">
              <span>FORM STATUS</span>
              <strong>Online enquiries are open</strong>
              <small>Messages are sent directly to the ClassGrid team.</small>
            </div>
          </aside>
          <form className="public-form" onSubmit={handleSubmit} noValidate>
            <label>
              Name
              <input name="name" autoComplete="name" required minLength={2} />
            </label>
            <label>
              Email
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <label>
              School name
              <input name="school" autoComplete="organization" required />
            </label>
            <label>
              Subject
              <select name="subject" required defaultValue="">
                <option value="" disabled>
                  Select an enquiry type
                </option>
                <option>Request a demonstration</option>
                <option>Product question</option>
                <option>Other enquiry</option>
              </select>
            </label>
            <label className="public-form-wide">
              Message
              <textarea name="message" rows={5} required minLength={10} />
            </label>
            {status === "sent" && (
              <p className="public-form-success" role="status">
                Thanks for reaching out. Your message has been sent to the
                ClassGrid team.
              </p>
            )}
            {status === "error" && (
              <p className="public-form-error" role="alert">
                We couldn’t send your message. Please try again in a moment.
              </p>
            )}
            <div className="public-form-wide">
              <button
                className="public-button"
                type="submit"
                disabled={status === "sending"}
              >
                {status === "sending" ? "Sending…" : "Send enquiry"}{" "}
                <ArrowRight size={17} />
              </button>
              <p className="public-form-help">
                Your enquiry will be emailed to the ClassGrid team.
              </p>
            </div>
          </form>
        </div>
        <CtaBand />
      </div>
    </>
  );
}

const legalMeta = {
  privacy: {
    title: "Privacy policy",
    description:
      "Privacy information for the current ClassGrid v1 application, including details that still require operational confirmation.",
  },
  terms: {
    title: "Terms of service",
    description:
      "Draft terms for the current single-school ClassGrid v1 application, subject to legal review.",
  },
};
export function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
export function TermsPage() {
  return <LegalPage kind="terms" />;
}
function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const isPrivacy = kind === "privacy";
  const meta = legalMeta[kind];
  return (
    <>
      <PageMeta
        title={meta.title}
        description={meta.description}
        path={`/${kind}`}
      />
      <div className="public-page-wrap public-legal">
        <PageIntro
          eyebrow={isPrivacy ? "PRIVACY" : "TERMS OF USE"}
          title={isPrivacy ? "Privacy policy" : "Terms of service"}
          description={`ClassGrid v1 · Draft for review · Updated ${new Date().toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" })}`}
        />
        <div className="public-legal-notice">
          <strong>Review required</strong>
          <p>
            This page contains draft information. Confirm operational details
            and obtain legal review before relying on or publishing it as a
            final policy.
          </p>
        </div>
        {isPrivacy ? (
          <>
            <LegalSection title="1. Scope">
              <p>
                This draft describes the current ClassGrid v1 application,
                deployed for one school environment. It does not describe a
                public school registration service or multi-tenant product.
              </p>
            </LegalSection>
            <LegalSection title="2. Information handled">
              <p>
                The application is designed to handle account and school
                timetable information entered by authorized users, including
                academic sessions, classes, subjects, teacher details and
                availability, rooms, assignments, periods and timetable records.
              </p>
              <p>
                Authentication and timetable operations use the ClassGrid
                application and API. The exact hosting, logs, backups and
                operational access arrangements must be confirmed by the
                operator.
              </p>
            </LegalSection>
            <LegalSection title="3. How information is used">
              <p>
                Information is used to provide authentication and the timetable
                management features available in the application, including
                configuration, generation, editing, validation and export.
              </p>
            </LegalSection>
            <LegalSection title="4. Sharing and service providers">
              <p>
                No third-party analytics or advertising integrations are
                documented in the reviewed frontend and backend routes. Confirm
                infrastructure, email delivery and any other service providers
                before publication.
              </p>
            </LegalSection>
            <LegalSection title="5. Retention and security">
              <p>
                Retention periods, backup handling, deletion procedures and
                security measures are not specified here and require
                confirmation from the application operator. Do not treat this
                draft as a security certification or compliance statement.
              </p>
            </LegalSection>
            <LegalSection title="6. Contact and updates">
              <p>
                A public contact submission endpoint is not currently
                configured. Add a verified contact channel and a process for
                privacy enquiries before publishing this policy.
              </p>
            </LegalSection>
          </>
        ) : (
          <>
            <LegalSection title="1. Application and access">
              <p>
                ClassGrid v1 is a timetable management application provided for
                use within a single school environment. Access is limited to
                accounts provisioned for that environment and is subject to the
                operator’s access controls.
              </p>
            </LegalSection>
            <LegalSection title="2. Acceptable use">
              <p>
                Users should use the application for legitimate school timetable
                planning and management, provide accurate information, protect
                their account credentials and avoid disrupting the application
                or other authorized users.
              </p>
            </LegalSection>
            <LegalSection title="3. School information">
              <p>
                The school and its authorized users are responsible for the
                accuracy and appropriateness of information entered into
                ClassGrid and for how timetable exports are distributed.
              </p>
            </LegalSection>
            <LegalSection title="4. Availability and changes">
              <p>
                Application availability, support arrangements, data backup and
                service change commitments have not been specified in this
                draft. These terms require review by the operator before
                publication.
              </p>
            </LegalSection>
            <LegalSection title="5. No subscription terms">
              <p>
                This draft covers the current v1 application only. It does not
                establish subscriptions, billing, payment, tenant registration
                or multi-school service terms.
              </p>
            </LegalSection>
            <LegalSection title="6. Legal review">
              <p>
                Governing law, liability, dispute handling, privacy obligations
                and other required contractual terms must be supplied and
                reviewed by qualified counsel before these terms are used.
              </p>
            </LegalSection>
          </>
        )}
        <CtaBand />
      </div>
    </>
  );
}
function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="public-legal-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

