import { Clock3 } from "lucide-react";
import type { TodayUpcomingLessons } from "../../interface/upcoming-lessons.interface";
// import "../../styles/public-site.css";

type Lesson = TodayUpcomingLessons["classArms"][number]["lessons"][number];

interface LessonCardProps {
  lesson: Lesson;
  tone: number; // 0 to 3
}

const LessonCard = ({ lesson, tone }: LessonCardProps) => {
  const live = lesson.status === "IN_PROGRESS";

  return (
    <div
      className={`public-lesson tone-${tone} h-full min-w-0 ${live ? "ring-2 ring-inset ring-primary-accent" : ""}`}
    >
      <p className="flex items-center gap-1 font-mono text-[0.625rem] text-[#52677c]">
        <Clock3 size={11} aria-hidden="true" />
        {lesson.startTime}–{lesson.endTime}
      </p>
      <strong title={lesson.subjectName}>{lesson.subjectName}</strong>
      <span>{lesson.teacherName}</span>
      {lesson.roomName && <small>{lesson.roomName}</small>}
      {live && <strong>In progress</strong>}
    </div>
  );
};

export default LessonCard;
