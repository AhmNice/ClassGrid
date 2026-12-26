export interface UpcomingLesson {
  id: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string;
  roomName: string | null;
  status: "IN_PROGRESS" | "UPCOMING";
}

export interface UpcomingClassArm {
  id: string;
  name: string;
  status: "READY" | "NO_LESSONS_TODAY" | "NO_REMAINING_LESSONS";
  lessons: UpcomingLesson[];
}

export interface TodayUpcomingLessons {
  status:
    "READY" | "NO_PUBLISHED_TIMETABLE" | "NO_SCHOOL_DAY" | "NO_LESSONS_TODAY";
  timeZone: string;
  generatedAt: string;
  nextRefreshAt: string | null;
  classArms: UpcomingClassArm[];
}
