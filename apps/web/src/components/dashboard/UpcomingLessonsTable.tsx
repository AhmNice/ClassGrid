import type { TodayUpcomingLessons } from "../../interface/upcoming-lessons.interface";
import LessonCard from "./LessonCard";

type ClassArms = TodayUpcomingLessons["classArms"];

const SLOTS = [0, 1, 2, 3];
const HEADINGS = ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4"];
const TONE_COUNT = 24; // tone-0 to tone-23 in the public CSS

// Subjects are numbered in order, so none share a tone until there are more than 24.
const getSubjectTones = (classArms: ClassArms) => {
  const subjects = [
    ...new Set(
      classArms.flatMap((arm) =>
        arm.lessons.map((lesson) => lesson.subjectName),
      ),
    ),
  ].sort((a, b) => a.localeCompare(b));

  return new Map(subjects.map((subject, i) => [subject, i % TONE_COUNT]));
};

const UpcomingLessonsTable = ({ classArms }: { classArms: ClassArms }) => {
  const tones = getSubjectTones(classArms);

  return (
    <div
      role="region"
      aria-label="Upcoming lessons by class arm"
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-outline-variant/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <table className="w-full min-w-[44rem] table-fixed border-collapse text-left">
        <caption className="sr-only">
          The next four lessons for each class arm
        </caption>
        <thead className="bg-surface-container-low text-xs text-on-surface-variant">
          <tr>
            <th
              scope="col"
              className="sticky left-0 w-32 bg-surface-container-low px-space-md py-space-sm font-medium"
            >
              Class arm
            </th>
            {HEADINGS.map((heading) => (
              <th
                key={heading}
                scope="col"
                className="px-space-sm py-space-sm font-medium"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classArms.map((arm) => (
            <tr key={arm.id} className="border-t border-outline-variant/30">
              <th
                scope="row"
                className="sticky left-0 bg-surface px-space-md py-space-sm text-sm font-semibold text-on-surface"
              >
                {arm.name}
              </th>
              {arm.status === "NO_LESSONS_TODAY" || arm.lessons.length === 0 ? (
                <td
                  colSpan={SLOTS.length}
                  className="px-space-md py-space-lg text-xs text-on-surface-variant"
                >
                  {arm.status === "NO_LESSONS_TODAY"
                    ? "No lessons scheduled today."
                    : "No remaining lessons today."}
                </td>
              ) : (
                SLOTS.map((slot) => {
                  const lesson = arm.lessons[slot];

                  return lesson ? (
                    <td key={slot} className="h-full p-1 align-top">
                      <LessonCard
                        lesson={lesson}
                        tone={tones.get(lesson.subjectName)!}
                      />
                    </td>
                  ) : (
                    <td
                      key={slot}
                      className="px-space-md text-xs text-on-surface-variant"
                    >
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">No lesson</span>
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
};

export default UpcomingLessonsTable;
