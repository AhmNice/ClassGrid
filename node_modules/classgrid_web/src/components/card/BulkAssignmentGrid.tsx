import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Save, Trash2 } from "lucide-react";
import api from "../../lib/axios";
import { borderFor, cx, FOCUS_RING, INPUT } from "../../utils/authUi";
import { useAssignmentStore } from "../../store/assignment.store";
import type {
  SubjectWithTeachers,
  TeacherSummary,
} from "../../interface/Teaching-assignment.interface";

export type SubjectAssignment = NonNullable<
  SubjectWithTeachers["assignments"]
>[number];

export interface AssignmentRemoval {
  subject: SubjectWithTeachers;
  assignment: SubjectAssignment;
}

interface BulkAssignmentGridProps {
  subjects: SubjectWithTeachers[];
  sessionId: string;
  classArmId: string;
  /** Refetch after a save. The grid stays disabled until this resolves. */
  onSaved: () => void | Promise<unknown>;
  /** Ask to remove the teacher from an already assigned subject. */
  onRemove: (
    subject: SubjectWithTeachers,
    assignment: SubjectAssignment,
  ) => void;
  onRemoveMany: (removals: AssignmentRemoval[]) => void;
}

/** Only the fields the user has touched. Numbers stay strings while editing. */
interface Draft {
  teacherId?: string;
  periods?: string;
  requiresDoublePeriod?: boolean;
  maxPeriodsPerDay?: string;
}

/** The values a row currently shows (baseline merged with the draft). */
interface RowValues {
  teacherId: string;
  periods: string;
  double: boolean;
  maxPerDay: string;
}

const MAX_PERIODS = 40;
const MAX_PER_DAY = 12;
const FALLBACK_PERIODS = 5;

const ICON_BUTTON =
  "grid h-8 w-8 place-items-center rounded-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface disabled:opacity-60 motion-reduce:transition-none";

const BUTTON =
  "inline-flex items-center gap-space-xs rounded-sm px-space-lg py-space-sm text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none";

const teacherName = (t: TeacherSummary) =>
  [t.title, t.firstName, t.lastName].filter(Boolean).join(" ");

const isAssigned = (s: SubjectWithTeachers) => (s.assignments?.length ?? 0) > 0;
const isCompatible = (s: SubjectWithTeachers) => s.isCompatible !== false;

const validPeriods = (raw: string) => {
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) && n >= 1 && n <= MAX_PERIODS;
};

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** Cross-field checks, mirrored from the server so errors show before saving. */
const fieldErrors = (v: RowValues) => {
  const out: { periods?: string; maxPerDay?: string } = {};
  if (!validPeriods(v.periods)) out.periods = `1 to ${MAX_PERIODS}`;

  const raw = v.maxPerDay.trim();
  if (raw !== "") {
    const max = Number(raw);
    const min = v.double ? 2 : 1;
    if (!Number.isInteger(max) || max < min || max > MAX_PER_DAY) {
      out.maxPerDay = v.double
        ? "At least 2 for a double period"
        : `${min} to ${MAX_PER_DAY}`;
    } else if (validPeriods(v.periods) && max > Number(v.periods)) {
      out.maxPerDay = "Cannot exceed periods per week";
    }
  }
  return out;
};

const BulkAssignmentGrid = ({
  subjects,
  sessionId,
  classArmId,
  onSaved,
  onRemove,
  onRemoveMany,
}: BulkAssignmentGridProps) => {
  const bulkCreate = useAssignmentStore((s) => s.createTeachingAssignmentsBulk);
  const bulkUpdate = useAssignmentStore((s) => s.updateTeachingAssignmentsBulk);

  const [draft, setDraft] = useState<Record<string, Draft>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [summary, setSummary] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [configDefault, setConfigDefault] = useState<number | null>(null);

  /* School-wide default, fetched once for the whole grid (not per row). */
  useEffect(() => {
    let active = true;
    api
      .get<{ data: { defaultPeriodsPerWeek: number } }>("/timetable-config")
      .then(({ data }) => {
        if (active && Number.isInteger(data.data.defaultPeriodsPerWeek)) {
          setConfigDefault(data.data.defaultPeriodsPerWeek);
        }
      })
      .catch(() => {
        // Not fatal: rows fall back to the subject default, then 5.
      });
    return () => {
      active = false;
    };
  }, []);

  const { open, assigned } = useMemo(
    () => ({
      open: subjects.filter((s) => !isAssigned(s) && isCompatible(s)),
      assigned: subjects.filter(isAssigned),
    }),
    [subjects],
  );
  const previousAssignedSubjectIds = useRef(
    new Set(assigned.map((subject) => subject.id)),
  );
  const activeAssignmentIds = useMemo(
    () =>
      new Set(
        assigned.flatMap((subject) => {
          const assignment = subject.assignments?.[0];
          return assignment ? [assignment.id] : [];
        }),
      ),
    [assigned],
  );

  useEffect(() => {
    const previousIds = previousAssignedSubjectIds.current;
    const removedSubjectIds = [...previousIds].filter(
      (id) => !assigned.some((subject) => subject.id === id),
    );
    previousAssignedSubjectIds.current = new Set(
      assigned.map((subject) => subject.id),
    );

    if (removedSubjectIds.length > 0) {
      setDraft((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(
            ([subjectId]) => !removedSubjectIds.includes(subjectId),
          ),
        ),
      );
      setRowErrors((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(
            ([subjectId]) => !removedSubjectIds.includes(subjectId),
          ),
        ),
      );
    }

    setSelectedIds((prev) => {
      const next = new Set(
        [...prev].filter((id) => activeAssignmentIds.has(id)),
      );
      return next.size === prev.size ? prev : next;
    });
  }, [activeAssignmentIds, assigned]);

  const selectedRemovals = assigned.flatMap((subject) => {
    const assignment = subject.assignments?.[0];
    return assignment && selectedIds.has(assignment.id)
      ? [{ subject, assignment }]
      : [];
  });
  const allAssignedSelected =
    assigned.length > 0 && selectedRemovals.length === assigned.length;

  /* ------------------------------ row values ------------------------------ */
  const defaultFor = (s: SubjectWithTeachers) =>
    s.defaultPeriodsPerWeek ?? configDefault ?? FALLBACK_PERIODS;

  /** What the server currently has (or the defaults for an open subject). */
  const baselineOf = (s: SubjectWithTeachers): RowValues => {
    const a = s.assignments?.[0];
    if (a) {
      return {
        teacherId: a.teacher.id,
        periods: String(a.periodsPerWeek),
        double: a.requiresDoublePeriod ?? false,
        maxPerDay: a.maxPeriodsPerDay != null ? String(a.maxPeriodsPerDay) : "",
      };
    }
    return {
      teacherId: "",
      periods: String(defaultFor(s)),
      double: false,
      maxPerDay: "",
    };
  };

  const valuesOf = (s: SubjectWithTeachers): RowValues => {
    const b = baselineOf(s);
    const d = draft[s.id];
    return {
      teacherId: d?.teacherId ?? b.teacherId,
      periods: d?.periods ?? b.periods,
      double: d?.requiresDoublePeriod ?? b.double,
      maxPerDay: d?.maxPeriodsPerDay ?? b.maxPerDay,
    };
  };

  const isChanged = (s: SubjectWithTeachers) => {
    if (!isCompatible(s)) return false;
    const v = valuesOf(s);
    if (!isAssigned(s)) return v.teacherId !== "";
    const b = baselineOf(s);
    return (
      v.teacherId !== b.teacherId ||
      v.periods.trim() !== b.periods ||
      v.double !== b.double ||
      v.maxPerDay.trim() !== b.maxPerDay
    );
  };

  const teacherOptionsFor = (s: SubjectWithTeachers): TeacherSummary[] => {
    const active = s.eligibleTeachers.filter((t) => t.isActive);
    const current = s.assignments?.[0]?.teacher;
    // Keep the current teacher selectable even if they have since been deactivated.
    if (current && !active.some((t) => t.id === current.id)) {
      return [current, ...active];
    }
    return active;
  };

  const creates = open.filter(isChanged);
  const updates = assigned.filter(isChanged);
  const changeCount = creates.length + updates.length;
  const invalidCount = [...creates, ...updates].filter((s) => {
    const e = fieldErrors(valuesOf(s));
    return !!e.periods || !!e.maxPerDay;
  }).length;
  const canSave = changeCount > 0 && invalidCount === 0 && !saving;
  // Stays up after a save so the result message isn't lost off-screen.
  const showBar = changeCount > 0 || saving || !!summary;

  const patchDraft = (subjectId: string, patch: Draft) => {
    setDraft((prev) => ({
      ...prev,
      [subjectId]: { ...prev[subjectId], ...patch },
    }));
    setRowErrors((prev) => {
      if (!prev[subjectId]) return prev;
      return Object.fromEntries(
        Object.entries(prev).filter(([id]) => id !== subjectId),
      );
    });
  };

  /* --------------------------------- save --------------------------------- */
  const handleSave = async () => {
    if (!canSave) return;

    setSaving(true);
    setSummary(null);
    setRowErrors({});

    const toMax = (v: RowValues) =>
      v.maxPerDay.trim() === "" ? null : Number(v.maxPerDay);

    const [createRes, updateRes] = await Promise.all([
      creates.length > 0
        ? bulkCreate({
            sessionId,
            classArmId,
            assignments: creates.map((s) => {
              const v = valuesOf(s);
              return {
                subjectId: s.id,
                teacherId: v.teacherId,
                periodsPerWeek: Number(v.periods),
                requiresDoublePeriod: v.double,
                maxPeriodsPerDay: toMax(v),
              };
            }),
          })
        : null,
      updates.length > 0
        ? bulkUpdate({
            updates: updates.map((s) => {
              const v = valuesOf(s);
              return {
                id: (s.assignments?.[0] as SubjectAssignment).id,
                teacherId: v.teacherId,
                periodsPerWeek: Number(v.periods),
                requiresDoublePeriod: v.double,
                maxPeriodsPerDay: toMax(v),
              };
            }),
          })
        : null,
    ]);

    const subjectByAssignmentId = new Map(
      assigned.flatMap((s) => {
        const id = s.assignments?.[0]?.id;
        return id ? [[id, s.id] as const] : [];
      }),
    );

    const errors: Record<string, string> = {};
    const doneIds = new Set<string>();
    let ok = 0;
    let failedCount = 0;
    let requestError: string | null = null;

    if (createRes) {
      if (createRes.data) {
        for (const c of createRes.data.created) {
          doneIds.add(c.subjectId);
          ok++;
        }
        for (const f of createRes.data.failed) {
          errors[f.subjectId] = f.message;
          failedCount++;
        }
      } else {
        requestError = createRes.message;
      }
    }

    if (updateRes) {
      if (updateRes.data) {
        for (const u of updateRes.data.updated) {
          const subjectId = subjectByAssignmentId.get(u.id);
          if (subjectId) doneIds.add(subjectId);
          ok++;
        }
        for (const f of updateRes.data.failed) {
          const subjectId = subjectByAssignmentId.get(f.id);
          if (subjectId) errors[subjectId] = f.message;
          failedCount++;
        }
      } else {
        requestError = requestError ?? updateRes.message;
      }
    }

    // Wait for fresh data BEFORE dropping the drafts, so saved rows never
    // flash back to their old values.
    if (ok > 0) await onSaved();

    setDraft((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([id]) => !doneIds.has(id)),
      ),
    );
    setRowErrors(errors);

    const parts: string[] = [];
    if (ok > 0) parts.push(`${plural(ok, "change", "changes")} saved`);
    if (failedCount > 0) {
      parts.push(
        `${plural(failedCount, "row", "rows")} could not be saved; see the highlighted rows`,
      );
    }
    if (requestError) parts.push(requestError);

    setSummary({
      tone: failedCount === 0 && !requestError ? "success" : "error",
      text: `${parts.join(". ")}.`,
    });
    setSaving(false);
  };

  const rows = [...open, ...assigned];

  return (
    <div className="flex flex-col gap-space-md">
      <p className="text-sm text-on-surface-variant">
        {assigned.length} of {rows.length} subjects shown have a teacher. Pick
        teachers for open subjects or edit any row, then save once.
      </p>

      {assigned.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-space-sm">
          <p aria-live="polite" className="text-sm text-on-surface-variant">
            {selectedRemovals.length} selected for removal
          </p>
          <div className="flex flex-wrap gap-space-sm">
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  allAssignedSelected
                    ? new Set()
                    : new Set(
                        assigned.flatMap((subject) => {
                          const assignment = subject.assignments?.[0];
                          return assignment ? [assignment.id] : [];
                        }),
                      ),
                )
              }
              disabled={saving}
              className={cx(
                BUTTON,
                "cursor-pointer border border-outline-variant bg-surface text-on-surface hover:bg-surface-container",
                FOCUS_RING,
              )}
            >
              {allAssignedSelected ? "Clear selection" : "Select all"}
            </button>
            <button
              type="button"
              onClick={() => onRemoveMany(selectedRemovals)}
              disabled={saving || selectedRemovals.length === 0}
              className={cx(
                BUTTON,
                "cursor-pointer bg-error text-on-error hover:bg-error/90",
                FOCUS_RING,
              )}
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove selected ({selectedRemovals.length})
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-sm border border-outline-variant">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <caption className="sr-only">
            Teachers assigned to each subject of this class arm. Edit a row,
            then use Save changes.
          </caption>
          <thead className="bg-surface-container text-xs font-medium text-on-surface-variant">
            <tr>
              <th scope="col" className="w-10 px-space-md py-space-sm">
                <span className="sr-only">Select assignment for removal</span>
              </th>
              <th scope="col" className="px-space-md py-space-sm">
                Subject
              </th>
              <th scope="col" className="px-space-md py-space-sm">
                Teacher
              </th>
              <th scope="col" className="px-space-md py-space-sm">
                Periods / week
              </th>
              <th scope="col" className="px-space-md py-space-sm">
                Max / day
              </th>
              <th scope="col" className="px-space-md py-space-sm">
                Double period
              </th>
              <th scope="col" className="px-space-md py-space-sm">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {rows.map((s) => {
              const current = s.assignments?.[0];
              const v = valuesOf(s);
              const changed = isChanged(s);
              const errs = changed ? fieldErrors(v) : {};
              const serverError = rowErrors[s.id];
              const teachers = teacherOptionsFor(s);
              const errorId = `bulk-error-${s.id}`;
              const isSelected = current ? selectedIds.has(current.id) : false;

              return (
                <tr
                  key={s.id}
                  className={changed ? "bg-surface-container/50" : undefined}
                >
                  <td className="px-space-md py-space-sm align-top">
                    {current && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(event) =>
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (event.target.checked) next.add(current.id);
                            else next.delete(current.id);
                            return next;
                          })
                        }
                        disabled={saving}
                        aria-label={`Select ${s.name} assignment for removal`}
                        className={cx(
                          "mt-space-xs h-4 w-4 accent-primary",
                          FOCUS_RING,
                        )}
                      />
                    )}
                  </td>
                  <td className="px-space-md py-space-sm align-top">
                    <p className="font-medium text-on-surface">{s.name}</p>
                    <p className="font-mono text-xs text-on-surface-variant">
                      {s.code}
                    </p>
                    {!isCompatible(s) && (
                      <p className="mt-space-xs max-w-64 text-xs text-warning">
                        Existing assignment is no longer valid:{" "}
                        {s.compatibilityIssue ??
                          "subject and class arm do not match"}
                        . Remove it to resolve this.
                      </p>
                    )}
                  </td>

                  <td className="min-w-64 px-space-md py-space-sm align-top">
                    {teachers.length === 0 ? (
                      <span className="text-xs text-on-surface-variant">
                        No eligible teachers for this subject.
                      </span>
                    ) : (
                      <select
                        aria-label={`Teacher for ${s.name}`}
                        aria-invalid={!!serverError}
                        aria-describedby={serverError ? errorId : undefined}
                        value={v.teacherId}
                        onChange={(e) =>
                          patchDraft(s.id, { teacherId: e.target.value })
                        }
                        disabled={saving || !isCompatible(s)}
                        className={cx(INPUT, borderFor(!!serverError))}
                      >
                        {!current && (
                          <option value="">Select a teacher…</option>
                        )}
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {teacherName(t)}
                            {t.staffCode ? ` — ${t.staffCode}` : ""}
                            {!t.isActive ? " (inactive)" : ""}
                          </option>
                        ))}
                      </select>
                    )}
                    {serverError && (
                      <p
                        id={errorId}
                        role="alert"
                        className="mt-space-xs rounded-sm bg-error-container px-space-sm py-space-xs text-xs text-on-error-container"
                      >
                        {serverError}
                      </p>
                    )}
                  </td>

                  <td className="px-space-md py-space-sm align-top">
                    <div className="w-24">
                      <input
                        type="number"
                        min={1}
                        max={MAX_PERIODS}
                        inputMode="numeric"
                        aria-label={`Periods per week for ${s.name}`}
                        aria-invalid={!!errs.periods}
                        value={v.periods}
                        onChange={(e) =>
                          patchDraft(s.id, { periods: e.target.value })
                        }
                        disabled={saving || !isCompatible(s)}
                        className={cx(INPUT, borderFor(!!errs.periods))}
                      />
                    </div>
                    {errs.periods && (
                      <p className="mt-space-xs text-xs text-warning">
                        {errs.periods}
                      </p>
                    )}
                  </td>

                  <td className="px-space-md py-space-sm align-top">
                    <div className="w-28">
                      <input
                        type="number"
                        min={v.double ? 2 : 1}
                        max={MAX_PER_DAY}
                        inputMode="numeric"
                        placeholder="Optional"
                        aria-label={`Maximum periods per day for ${s.name}`}
                        aria-invalid={!!errs.maxPerDay}
                        value={v.maxPerDay}
                        onChange={(e) =>
                          patchDraft(s.id, { maxPeriodsPerDay: e.target.value })
                        }
                        disabled={saving || !isCompatible(s)}
                        className={cx(INPUT, borderFor(!!errs.maxPerDay))}
                      />
                    </div>
                    {errs.maxPerDay && (
                      <p className="mt-space-xs text-xs text-warning">
                        {errs.maxPerDay}
                      </p>
                    )}
                  </td>

                  <td className="px-space-md py-space-sm align-top">
                    <label className="inline-flex items-center gap-space-sm pt-space-sm text-sm text-on-surface">
                      <input
                        type="checkbox"
                        checked={v.double}
                        onChange={(e) =>
                          patchDraft(s.id, {
                            requiresDoublePeriod: e.target.checked,
                          })
                        }
                        disabled={saving || !isCompatible(s)}
                        className={cx("h-4 w-4 accent-primary", FOCUS_RING)}
                      />
                      Requires
                    </label>
                  </td>

                  <td className="px-space-md py-space-sm align-top">
                    {current && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onRemove(s, current)}
                          disabled={saving}
                          aria-label={`Remove teacher from ${s.name}`}
                          className={cx(ICON_BUTTON, FOCUS_RING)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showBar && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="sticky bottom-space-md z-10 flex flex-wrap items-center justify-between gap-space-md rounded-sm border border-outline-variant bg-surface p-space-md shadow-lg"
        >
          <div
            aria-live="polite"
            className="flex flex-col gap-space-xs text-sm text-on-surface"
          >
            {changeCount > 0 && (
              <p>
                <span className="font-medium">Unsaved changes:</span>{" "}
                <span className="font-mono text-xs">
                  {creates.length} added · {updates.length} edited
                </span>
                {invalidCount > 0 && (
                  <span className="ml-space-sm text-xs text-warning">
                    Fix {plural(invalidCount, "row", "rows")} to save
                  </span>
                )}
              </p>
            )}
            {summary && (
              <p
                className={cx(
                  "rounded-sm px-space-sm py-space-xs text-xs",
                  summary.tone === "error"
                    ? "bg-error-container text-on-error-container"
                    : "bg-primary-container text-on-primary-container",
                )}
              >
                {summary.text}
              </p>
            )}
          </div>

          <div className="flex gap-space-sm">
            {changeCount > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDraft({});
                    setRowErrors({});
                    setSummary(null);
                  }}
                  disabled={saving}
                  className={cx(
                    BUTTON,
                    "text-on-surface hover:bg-surface-container",
                    FOCUS_RING,
                  )}
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canSave}
                  className={cx(
                    BUTTON,
                    "bg-primary text-on-primary hover:bg-primary-hover",
                    FOCUS_RING,
                  )}
                >
                  {saving ? (
                    <Loader2
                      size={14}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save size={14} aria-hidden="true" />
                  )}
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </>
            ) : (
              !saving && (
                <button
                  type="button"
                  onClick={() => setSummary(null)}
                  className={cx(
                    BUTTON,
                    "text-on-surface hover:bg-surface-container",
                    FOCUS_RING,
                  )}
                >
                  Dismiss
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkAssignmentGrid;
