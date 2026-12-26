import { BookOpen, DoorOpen, GraduationCap, Users } from "lucide-react";
import { useEffect } from "react";
import MainLayout from "../../layout/MainLayout";
import DashboardHeader from "../../components/dashboard/DashboardHeader";
import QuickActions from "../../components/dashboard/QuickActions";
import RecentActivity from "../../components/dashboard/RecentActivity";
import ResourceGrid from "../../components/dashboard/ResourceGrid";
import SessionOverview from "../../components/dashboard/SessionOverview";
import TodayUpcomingLessons from "../../components/dashboard/TodayUpcomingLessons";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useClassStore } from "../../store/class.store";
import { useRoomStore } from "../../store/room.store";
import { useSubjectStore } from "../../store/subject.store";
import { useTeacherStore } from "../../store/teacher.store";
import { useTimetableStore } from "../../store/timetable.store";

const Dashboard = () => {
  const currentSession = useAcademicSessionStore(
    (state) => state.currentSession,
  );
  const sessionLoading = useAcademicSessionStore((state) => state.loading);
  const sessionError = useAcademicSessionStore((state) => state.error);
  const getCurrentSession = useAcademicSessionStore(
    (state) => state.getCurrentSession,
  );

  const timetables = useTimetableStore((state) => state.timeTables);
  const getTimeTables = useTimetableStore((state) => state.getTimeTables);
  const classes = useClassStore((state) => state.classes);
  const getClassLevels = useClassStore((state) => state.getClassLevels);
  const teachers = useTeacherStore((state) => state.teachers);
  const getTeachers = useTeacherStore((state) => state.getTeachers);
  const subjects = useSubjectStore((state) => state.subjects);
  const getSubjects = useSubjectStore((state) => state.getSubjects);
  const rooms = useRoomStore((state) => state.rooms);
  const getRooms = useRoomStore((state) => state.getRooms);

  useEffect(() => {
    void getCurrentSession();
    void getClassLevels();
    void getTeachers();
    void getSubjects();
    void getRooms();
  }, [getCurrentSession, getClassLevels, getTeachers, getSubjects, getRooms]);

  useEffect(() => {
    if (currentSession?.id)
      void getTimeTables({ sessionId: currentSession.id });
  }, [currentSession?.id, getTimeTables]);

  const resources = [
    {
      label: "Classes",
      count: classes.length,
      icon: GraduationCap,
      to: "/classes/level",
    },
    { label: "Teachers", count: teachers.length, icon: Users, to: "/teachers" },
    {
      label: "Subjects",
      count: subjects.length,
      icon: BookOpen,
      to: "/subjects",
    },
    { label: "Rooms", count: rooms.length, icon: DoorOpen, to: "/rooms" },
  ];

  return (
    <MainLayout>
      <div className="space-y-8">
        <DashboardHeader />
        <SessionOverview
          session={currentSession}
          loading={sessionLoading}
          error={sessionError}
          timetables={timetables}
        />
        <TodayUpcomingLessons />
        <ResourceGrid resources={resources} />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)]">
          <QuickActions />
          <RecentActivity timetables={timetables} />
        </div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
