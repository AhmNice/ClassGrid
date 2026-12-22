import {
  seedSubjectsWithClient,
  type SubjectSeedDatabase,
} from "../subject.seed.js";

type Stage = "JSS" | "SS";

type SchoolRecord = { id: string; name: string };
type TrackRecord = {
  id: string;
  schoolId: string;
  name: string;
  isActive: boolean;
  isDefault: boolean;
};
type SubjectRecord = {
  id: string;
  schoolId: string;
  name: string;
  code: string | null;
  classStage: Stage[];
  academicTrackId: string | null;
  isActive: boolean;
  defaultPeriodsPerWeek: number | null;
  defaultMaxPeriodsPerDay: number | null;
};
type Database = {
  school: { findMany: jest.Mock };
  academicTrack: { findMany: jest.Mock; create: jest.Mock };
  subject: { findMany: jest.Mock; create: jest.Mock; update: jest.Mock };
};

const db: Database = {
  school: { findMany: jest.fn() },
  academicTrack: { findMany: jest.fn(), create: jest.fn() },
  subject: { findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
};
let schools: SchoolRecord[];
let tracks: TrackRecord[];
let subjects: SubjectRecord[];
let nextId: number;
let updateCount: number;

const DEFAULT_NAMES = ["Science", "Arts", "Commercial"] as const;
const SUBJECT_TRACKS = {
  Science: [
    "Physics",
    "Chemistry",
    "Biology",
    "Further Mathematics",
    "Agricultural Science",
    "Technical Drawing",
  ],
  Arts: [
    "Literature in English",
    "Government",
    "History",
    "Christian Religious Studies",
    "Islamic Religious Studies",
  ],
  Commercial: [
    "Accounting",
    "Commerce",
    "Economics",
    "Financial Accounting",
    "Insurance",
  ],
} as const;

function makeDefaultTracks(schoolId: string): TrackRecord[] {
  return DEFAULT_NAMES.map((name) => ({
    id: `${schoolId}-${name.toLowerCase()}`,
    schoolId,
    name,
    isActive: true,
    isDefault: true,
  }));
}

function existingSubject(
  data: Partial<SubjectRecord> & Pick<SubjectRecord, "schoolId" | "name">,
): SubjectRecord {
  return {
    id: `existing-${nextId++}`,
    code: null,
    classStage: ["SS"],
    academicTrackId: null,
    isActive: true,
    defaultPeriodsPerWeek: null,
    defaultMaxPeriodsPerDay: null,
    ...data,
  };
}

function tracksFor(schoolId: string): TrackRecord[] {
  return tracks.filter((track) => track.schoolId === schoolId);
}

function subjectsFor(schoolId: string): SubjectRecord[] {
  return subjects.filter((subject) => subject.schoolId === schoolId);
}

function runSeed(): Promise<void> {
  return seedSubjectsWithClient(db as unknown as SubjectSeedDatabase);
}

beforeEach(() => {
  schools = [{ id: "school-1", name: "School One" }];
  tracks = makeDefaultTracks("school-1");
  subjects = [];
  nextId = 1;
  updateCount = 0;

  db.school.findMany.mockImplementation(async () => schools);
  db.academicTrack.findMany.mockImplementation(
    async ({ where }: { where: { schoolId: string } }) =>
      tracksFor(where.schoolId),
  );
  db.academicTrack.create.mockImplementation(
    async ({ data }: { data: Omit<TrackRecord, "id"> }) => {
      const track = { ...data, id: `track-${nextId++}` };
      tracks.push(track);
      return track;
    },
  );
  db.subject.findMany.mockImplementation(
    async ({ where }: { where: { schoolId: string } }) =>
      subjectsFor(where.schoolId),
  );
  db.subject.create.mockImplementation(
    async ({ data }: { data: Omit<SubjectRecord, "id"> }) => {
      const subject = { ...data, id: `subject-${nextId++}` };
      subjects.push(subject);
      return subject;
    },
  );
  db.subject.update.mockImplementation(
    async ({
      where,
      data,
    }: {
      where: { id: string };
      data: { academicTrackId: string | null };
    }) => {
      const subject = subjects.find((item) => item.id === where.id);
      if (!subject) throw new Error("Subject not found");
      subject.academicTrackId = data.academicTrackId;
      updateCount++;
      return subject;
    },
  );
  jest.spyOn(console, "log").mockImplementation(() => undefined);
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("subject seed academic tracks", () => {
  it("classifies SS subjects per school and keeps JSS/general subjects trackless across reruns", async () => {
    schools = [
      { id: "school-1", name: "School One" },
      { id: "school-2", name: "School Two" },
    ];
    tracks = [
      ...makeDefaultTracks("school-1"),
      ...makeDefaultTracks("school-2"),
    ];

    await runSeed();

    for (const school of schools) {
      const schoolTracks = tracksFor(school.id);
      const schoolSubjects = subjectsFor(school.id);
      const trackId = (name: string) =>
        schoolTracks.find((track) => track.name === name)?.id;

      for (const [trackName, names] of Object.entries(SUBJECT_TRACKS)) {
        for (const name of names) {
          expect(
            schoolSubjects.find((subject) => subject.name === name)
              ?.academicTrackId,
          ).toBe(trackId(trackName));
        }
      }

      for (const name of [
        "Mathematics",
        "English Language",
        "Civic Education",
        "Computer Studies",
        "Basic Science",
        "Basic Technology",
        "Social Studies",
      ]) {
        expect(
          schoolSubjects.find((subject) => subject.name === name)
            ?.academicTrackId,
        ).toBeNull();
      }

      expect(
        schoolSubjects
          .filter((subject) => subject.classStage.includes("JSS"))
          .every((subject) => subject.academicTrackId === null),
      ).toBe(true);
      expect(
        schoolSubjects.every((subject) =>
          subject.academicTrackId === null
            ? true
            : schoolTracks.some(
                (track) => track.id === subject.academicTrackId,
              ),
        ),
      ).toBe(true);
      expect(schoolSubjects).toHaveLength(23);
    }

    const subjectCount = subjects.length;
    const trackCount = tracks.length;
    await runSeed();

    expect(subjects).toHaveLength(subjectCount);
    expect(tracks).toHaveLength(trackCount);
    expect(db.subject.create).toHaveBeenCalledTimes(subjectCount);
  });

  it("creates missing default tracks using school-local IDs", async () => {
    tracks = [];

    await runSeed();

    expect(tracksFor("school-1")).toHaveLength(3);
    expect(
      tracksFor("school-1")
        .map((track) => track.name)
        .sort(),
    ).toEqual([...DEFAULT_NAMES].sort());
    expect(
      tracksFor("school-1").every((track) => track.isActive && track.isDefault),
    ).toBe(true);
    expect(
      subjectsFor("school-1").find((subject) => subject.name === "Physics")
        ?.academicTrackId,
    ).toBe(tracksFor("school-1").find((track) => track.name === "Science")?.id);
  });

  it("uses normalized existing track names and skips subjects for inactive tracks", async () => {
    tracks = [
      {
        ...makeDefaultTracks("school-1")[0]!,
        name: " science ",
        isActive: false,
      },
      ...makeDefaultTracks("school-1").slice(1),
    ];

    await runSeed();

    expect(tracksFor("school-1")).toHaveLength(3);
    expect(
      subjectsFor("school-1").some((subject) => subject.name === "Physics"),
    ).toBe(false);
    expect(
      subjectsFor("school-1").some(
        (subject) => subject.name === "Further Mathematics",
      ),
    ).toBe(false);
    expect(
      subjectsFor("school-1").find((subject) => subject.name === "Government")
        ?.academicTrackId,
    ).toBe(tracksFor("school-1").find((track) => track.name === "Arts")?.id);
  });

  it("preserves existing conflicting subject data and skips stage or code collisions", async () => {
    const artsTrack = tracksFor("school-1").find(
      (track) => track.name === "Arts",
    )!;
    subjects = [
      existingSubject({
        schoolId: "school-1",
        name: "Physics",
        code: "PHY",
        classStage: ["SS"],
        academicTrackId: artsTrack.id,
        isActive: false,
        defaultPeriodsPerWeek: 9,
      }),
      existingSubject({
        schoolId: "school-1",
        name: "Chemistry",
        code: "CHE",
        classStage: ["SS"],
        defaultPeriodsPerWeek: 6,
      }),
      existingSubject({
        schoolId: "school-1",
        name: "Government",
        code: "GOV",
        classStage: ["JSS"],
      }),
      existingSubject({
        schoolId: "school-1",
        name: "Custom Subject",
        code: "FMT",
        classStage: ["SS"],
      }),
    ];

    await runSeed();

    expect(subjects).toHaveLength(4 + 19);
    expect(
      subjects.find((subject) => subject.name === "Physics"),
    ).toMatchObject({
      academicTrackId: artsTrack.id,
      isActive: false,
      defaultPeriodsPerWeek: 9,
    });
    expect(
      subjects.filter((subject) => subject.name === "Government"),
    ).toHaveLength(1);
    expect(subjects.find((subject) => subject.code === "FMT")?.name).toBe(
      "Custom Subject",
    );
    expect(
      subjects.find((subject) => subject.name === "Chemistry"),
    ).toMatchObject({
      academicTrackId: tracksFor("school-1").find(
        (track) => track.name === "Science",
      )?.id,
      defaultPeriodsPerWeek: 6,
    });
    expect(
      subjects.some((subject) => subject.name === "Further Mathematics"),
    ).toBe(false);
    expect(updateCount).toBe(1);
  });
});
