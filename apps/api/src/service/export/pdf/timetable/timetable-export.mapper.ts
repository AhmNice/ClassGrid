import type {
  ITimetableExportDetails,
  ITimetableExportPeriodSchedule,
  ITimetableExportDocument,
  ITimetableExportPeriod,
  ITimetableExportClass,
  ITimetableExportEntry,
  ITimetableExportMetadata,
} from "./timetable-export.types.js";
import type { ITimetableEntryResponse } from "@/model/timetable/entry/timetable-entry.interface.js";
import type { DayOfWeek } from "@/model/school/school.interface.js";

export interface ITimetableExportMapperInput {
  timetable: ITimetableExportDetails;
  periodSchedules: ITimetableExportPeriodSchedule[];
  entries: ITimetableEntryResponse[];
}

const mapMetadata = (
  timetable: ITimetableExportDetails,
  periodSchedules: ITimetableExportPeriodSchedule[],
): ITimetableExportMetadata => {
  const { term } = timetable;
  const { session } = term;
  const { school } = session;

  return {
    school: {
      name: school.name,
      logoUrl: school.logoUrl,
      address: school.address,
      phone: school.phone,
    },
    academic: {
      sessionName: session.name,
      termName: term.name,
    },
    timetable: {
      id: timetable.id,
      name: timetable.name,
      version: timetable.version,
      status: timetable.status,
      publishedAt: timetable.publishedAt,
    },
    workingDays: school.workingDays,
    periodSchedules,
  };
};

const mapPeriod = (
  period: ITimetableEntryResponse["period"],
): ITimetableExportPeriod => ({
  id: period.id,
  name: period.name,
  sequence: period.sequence,
  startTime: period.startTime,
  endTime: period.endTime,
  kind: period.kind,
});

const mapEntry = (entry: ITimetableEntryResponse): ITimetableExportEntry => ({
  id: entry.id,
  periodId: entry.periodId,
  subject: {
    name: entry.assignment.subject.name,
    code: entry.assignment.subject.code,
  },
  teacher: {
    title: entry.assignment.teacher.title,
    firstName: entry.assignment.teacher.firstName,
    lastName: entry.assignment.teacher.lastName,
  },
  room: entry.room
    ? {
        id: entry.room.id,
        name: entry.room.name,
      }
    : null,
  note: entry.note,
});

const mapDay = (
  dayOfWeek: DayOfWeek,
  classEntries: ITimetableEntryResponse[],
  periodSchedules: ITimetableExportPeriodSchedule[],
) => {
  const classPeriodIds = new Set(classEntries.map((entry) => entry.periodId));

  const daySchedules = periodSchedules.filter((schedule) =>
    schedule.applicableDays.includes(dayOfWeek),
  );

  // Prefer the schedules this class actually has lessons in
  const classSchedules = daySchedules.filter((schedule) =>
    schedule.periods.some((period) => classPeriodIds.has(period.id)),
  );

  const schedules = classSchedules.length ? classSchedules : daySchedules;

  const periodsById = new Map(
    schedules
      .flatMap((schedule) => schedule.periods)
      .map((period) => [period.id, period]),
  );

  const dayEntries = classEntries.filter(
    (entry) => entry.dayOfWeek === dayOfWeek,
  );

  for (const entry of dayEntries) {
    if (!periodsById.has(entry.periodId)) {
      periodsById.set(entry.periodId, mapPeriod(entry.period));
    }
  }

  return {
    dayOfWeek,
    periods: Array.from(periodsById.values()).sort(
      (a, b) => a.sequence - b.sequence,
    ),
    entries: dayEntries.map(mapEntry),
  };
};

const mapClasses = (
  entries: ITimetableEntryResponse[],
  workingDays: DayOfWeek[],
  periodSchedules: ITimetableExportPeriodSchedule[],
): ITimetableExportClass[] => {
  const entriesByClass = new Map<string, ITimetableEntryResponse[]>();

  for (const entry of entries) {
    // Use the assignment's canonical class arm. The entry's classArmId is a
    // denormalized copy and can be stale after an assignment is changed.
    const classArmId = entry.assignment.classArm.id;
    const classEntries = entriesByClass.get(classArmId) ?? [];
    classEntries.push(entry);
    entriesByClass.set(classArmId, classEntries);
  }

  return Array.from(entriesByClass.values())
    .map((classEntries) => {
      const { classArm } = classEntries[0].assignment;

      return {
        classArmId: classArm.id,
        classArmName: classArm.name,
        classLevel: classArm.classLevel.name,
        days: workingDays.map((dayOfWeek) =>
          mapDay(dayOfWeek, classEntries, periodSchedules),
        ),
      };
    })
    .sort(
      (a, b) =>
        a.classLevel.localeCompare(b.classLevel, undefined, {
          numeric: true,
          sensitivity: "base",
        }) ||
        a.classArmName.localeCompare(b.classArmName, undefined, {
          numeric: true,
          sensitivity: "base",
        }),
    );
};

export const mapTimetableExport = ({
  timetable,
  periodSchedules,
  entries,
}: ITimetableExportMapperInput): ITimetableExportDocument => {
  const metadata = mapMetadata(timetable, periodSchedules);
  const classes = mapClasses(entries, metadata.workingDays, periodSchedules);

  return { metadata, classes };
};
