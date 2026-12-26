import {
  CalendarDays,
  Download,
  DoorOpen,
  MousePointer2,
  ShieldAlert,
  UsersRound,
  WandSparkles,
} from "lucide-react";

export const features = [
  {
    icon: WandSparkles,
    title: "Automatic timetable generation",
    text: "Bring configured periods, teaching assignments, availability and scheduling rules together to generate a timetable draft.",
  },
  {
    icon: UsersRound,
    title: "Teacher and subject allocation",
    text: "Maintain subjects and teachers, then record which teacher is assigned to each class and subject.",
  },
  {
    icon: DoorOpen,
    title: "Classroom scheduling",
    text: "Add rooms to the school setup and place lessons within the available timetable periods.",
  },
  {
    icon: MousePointer2,
    title: "Manual timetable editing",
    text: "Review a generated timetable and adjust lesson placements in the timetable editor.",
  },
  {
    icon: ShieldAlert,
    title: "Conflict detection",
    text: "Validate timetable arrangements against scheduling constraints and review conflicts that need attention.",
  },
  {
    icon: CalendarDays,
    title: "Timetable views",
    text: "Review schedules by class and use the master timetable view to see arrangements across the school.",
  },
  {
    icon: Download,
    title: "PDF export",
    text: "Export timetable views as PDF documents for printing and distribution through your school’s usual channels.",
  },
];
