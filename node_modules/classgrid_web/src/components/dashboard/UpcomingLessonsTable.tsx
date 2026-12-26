import { Clock3 } from "lucide-react";
import type { TodayUpcomingLessons } from "../../interface/upcoming-lessons.interface";

type ClassArms = TodayUpcomingLessons["classArms"];

const SLOTS = [0, 1, 2, 3];
const HEADINGS = ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"];
const TONES = [
  "bg-primary-container/50",
  "bg-info-container/50",
  "bg-success-container/50",
  "bg-surface-container-high",
];

// The same subject always gets the same tone.
const toneFor = (subject: string) =>
  TONES[[...subject].reduce((sum, char) => sum + char.charCodeAt(0), 0) % TONES.length];

const UpcomingLessonsTable = ({ classArms }: { classArms: ClassArms }) => (
  <div
    role="region"
    aria-label="Upcoming lessons by class arm"
    tabIndex={0}
    className="overflow-x-auto rounded-lg border border-outline-variant/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <table className="w-full min-w-[44rem] table-fixed border-collapse text-left">
      <caption className="sr-only">The next four lessons for each class arm</caption>
      <thead className="bg-surface-container-low text-xs text-on-surface-variant">
        <tr>
          <th scope="col" className="sticky left-0 w-32 bg-surface-container-low px-space-md py-space-sm font-medium">Class arm</th>
          {HEADINGS.map((heading) => (
            <th key={heading} scope="col" className="px-space-sm py-space-sm font-medium">{heading}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {classArms.map((arm) => (
          <tr key={arm.id} className="border-t border-outline-variant/30">
            <th scope="row" className="sticky left-0 bg-surface px-space-md py-space-sm text-sm font-semibold text-on-surface">
              {arm.name}
            </th>
            {arm.status === "NO_LESSONS_TODAY" || arm.lessons.length === 0 ? (
              <td colSpan={SLOTS.length} className="px-space-md py-space-lg text-xs text-on-surface-variant">
                {arm.status === "NO_LESSONS_TODAY" ? "No lessons scheduled today." : "No remaining lessons today."}
              </td>
            ) : (
              SLOTS.map((slot) => {
                const lesson = arm.lessons[slot];
                if (!lesson) {
                  return (
                    <td key={slot} className="px-space-md text-xs text-on-surface-variant">
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">No lesson</span>
                    </td>
                  );
                }
                const live = lesson.status === "IN_PROGRESS";
                return (
                  <td key={slot} className="h-full p-1 align-top">
                    <div className={`h-full min-w-0 rounded-control px-space-sm py-space-sm ${toneFor(lesson.subjectName)} ${live ? "ring-2 ring-inset ring-primary-accent" : ""}`}>
                      <p className="flex items-center gap-1 font-mono text-[0.6875rem] text-on-surface-variant">
                        <Clock3 size={11} aria-hidden="true" />
                        {lesson.startTime}–{lesson.endTime}
                      </p>
                      <p className="mt-1 truncate text-xs font-semibold text-on-surface">{lesson.subjectName}</p>
                      <p className="truncate text-[0.6875rem] text-on-surface-variant">{lesson.teacherName}</p>
                      {lesson.roomName && <p className="truncate text-[0.625rem] text-on-surface-variant">{lesson.roomName}</p>}
                      {live && <p className="mt-1 text-[0.625rem] font-semibold text-on-surface">In progress</p>}
                    </div>
                  </td>
                );
              })
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default UpcomingLessonsTable;
