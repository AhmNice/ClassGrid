import { useEffect, useId, useState } from "react";
import type { ITeacher } from "../../interface/teacher.interface";
import type { ITeachingAssignmentDetails } from "../../interface/Teaching-assignment.interface";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useAssignmentStore } from "../../store/assignment.store";

interface TeacherInspectorProps {
  item: ITeacher | null;
}

const TITLE_LABELS: Record<string, string> = {
  Mr: "Mr.",
  Mrs: "Mrs.",
  Miss: "Miss",
  Ms: "Ms.",
  Dr: "Dr.",
  Prof: "Prof.",
  Engr: "Engr.",
};

const Detail = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex min-w-0 flex-col py-space-sm">
    <dt className="font-mono text-xs text-on-surface-variant">{label}</dt>
    <dd className="truncate text-left text-sm font-medium text-on-surface">{children}</dd>
  </div>
);

const TeacherInspector = ({ item }: TeacherInspectorProps) => {
  const titleId = useId();
  const currentSession = useAcademicSessionStore((state) => state.currentSession);
  const getCurrentSession = useAcademicSessionStore((state) => state.getCurrentSession);
  const getTeacherTeachingAssignments = useAssignmentStore(
    (state) => state.getTeacherTeachingAssignments,
  );
  const [assignments, setAssignments] = useState<ITeachingAssignmentDetails[]>([]);
  const [workloadLoading, setWorkloadLoading] = useState(false);
  const [workloadError, setWorkloadError] = useState<string | null>(null);
  const sessionId = currentSession?.id;

  useEffect(() => {
    if (!currentSession) void getCurrentSession();
  }, [currentSession, getCurrentSession]);

  useEffect(() => {
    let active = true;
    if (!item || !sessionId) {
      setAssignments([]);
      setWorkloadError(null);
      return () => { active = false; };
    }

    setWorkloadLoading(true);
    setWorkloadError(null);
    void getTeacherTeachingAssignments(item.id, sessionId).then((result) => {
      if (!active) return;
      setAssignments(result.success ? result.data ?? [] : []);
      setWorkloadError(result.success ? null : result.message);
      setWorkloadLoading(false);
    });
    return () => { active = false; };
  }, [item?.id, sessionId, getTeacherTeachingAssignments]);

  const assignedPeriods = assignments.reduce(
    (total, assignment) => total + assignment.periodsPerWeek,
    0,
  );
  const name = item
    ? `${item.title ? `${TITLE_LABELS[item.title] ?? item.title} ` : ""}${item.firstName} ${item.lastName}`
    : "";

  return (
    <section
      aria-labelledby={titleId}
      className="flex max-h-min flex-col gap-2 self-start overflow-hidden rounded-sm border border-outline-variant/40 bg-surface p-space-md lg:sticky lg:top-20"
    >
      <header className="space-y-space-sm">
        <div className="flex flex-wrap items-center gap-space-sm">
          <span className="rounded-sm bg-primary px-space-sm py-space-xs font-mono text-xs font-bold uppercase tracking-wide text-on-primary">
            Inspector
          </span>
          {item && (
            <span
              className={`rounded-sm px-space-sm py-space-xs font-mono text-xs font-medium ${
                item.isActive
                  ? "bg-success-container text-on-success-container"
                  : "bg-surface-container text-on-surface-variant"
              }`}
            >
              {item.isActive ? "Active" : "Inactive"}
            </span>
          )}
        </div>
        <div aria-live="polite" className="space-y-space-xs">
          <h3 id={titleId} className="font-heading text-base font-bold leading-tight text-primary">
            {item ? name : "No teacher selected"}
          </h3>
          <p className="font-mono text-xs text-on-surface-variant">
            {item?.staffCode || (item ? "Staff code not set" : "Choose a teacher from the list to see their details.")}
          </p>
        </div>
      </header>

      {item && (
        <>
        <dl className="grid grid-cols-2 gap-x-space-md rounded-sm bg-surface-container p-space-md">
          <Detail label="Email">
            {item.email ? <a className="hover:underline" href={`mailto:${item.email}`}>{item.email}</a> : "Not provided"}
          </Detail>
          <Detail label="Phone">
            {item.phone ? <a className="hover:underline" href={`tel:${item.phone}`}>{item.phone}</a> : "Not provided"}
          </Detail>
          <Detail label="Daily limit">{item.maxPeriodsPerDay ?? "No limit"}</Detail>
          <Detail label="Weekly limit">{item.maxPeriodsPerWeek ?? "No limit"}</Detail>
          <Detail label="Consecutive limit">{item.maxConsecutivePeriods ?? "No limit"}</Detail>
          <Detail label="Added">{new Date(item.createdAt).toLocaleDateString()}</Detail>
        </dl>
        <section aria-label="Teaching workload" className="space-y-space-sm rounded-sm border border-outline-variant/40 p-space-md">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-heading text-sm font-bold text-primary">Teaching workload</h4>
            <span className="font-mono text-xs text-on-surface-variant">
              {workloadLoading
                ? "Loading…"
                : `${assignedPeriods}${item.maxPeriodsPerWeek == null ? "" : ` / ${item.maxPeriodsPerWeek}`} periods / week`}
            </span>
          </div>
          {!workloadLoading && assignments.length > 0 && (
            <ul className="divide-y divide-outline-variant/40">
              {assignments.map((assignment) => (
                <li key={assignment.id} className="flex items-center justify-between gap-3 py-space-sm text-xs">
                  <span className="min-w-0 truncate text-on-surface">
                    {assignment.subject.name} <span className="text-on-surface-variant">· {assignment.classArm.classLevel.name} {assignment.classArm.name}</span>
                  </span>
                  <span className="shrink-0 font-mono font-medium text-on-surface-variant">
                    {assignment.periodsPerWeek} / wk
                  </span>
                </li>
              ))}
            </ul>
          )}
          {!workloadLoading && workloadError && (
            <p role="status" className="text-xs text-on-surface-variant">{workloadError}</p>
          )}
          {!workloadLoading && !workloadError && assignments.length === 0 && (
            <p className="text-xs text-on-surface-variant">
              {sessionId ? "No teaching assignments in the current session." : "Current academic session unavailable."}
            </p>
          )}
        </section>
        </>
      )}
    </section>
  );
};

export default TeacherInspector;
