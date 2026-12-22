import { basename } from "node:path";
const JSS = "JSS";
const SS = "SS";
const DEFAULT_TRACKS = ["Science", "Arts", "Commercial"];
const SUBJECTS = [
    {
        name: "Mathematics",
        code: "MTH",
        classStage: [JSS, SS],
        defaultPeriodsPerWeek: 5,
        defaultMaxPeriodsPerDay: 2,
        defaultMaxConsecutive: 2,
    },
    {
        name: "English Language",
        code: "ENG",
        classStage: [JSS, SS],
        defaultPeriodsPerWeek: 5,
        defaultMaxPeriodsPerDay: 2,
        defaultMaxConsecutive: 2,
    },
    {
        name: "Basic Science",
        code: "BSC",
        classStage: [JSS],
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Basic Technology",
        code: "BTE",
        classStage: [JSS],
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Physics",
        code: "PHY",
        classStage: [SS],
        trackName: "Science",
        defaultPeriodsPerWeek: 4,
        defaultMaxPeriodsPerDay: 2,
        defaultMaxConsecutive: 2,
    },
    {
        name: "Chemistry",
        code: "CHE",
        classStage: [SS],
        trackName: "Science",
        defaultPeriodsPerWeek: 4,
        defaultMaxPeriodsPerDay: 2,
        defaultMaxConsecutive: 2,
    },
    {
        name: "Biology",
        code: "BIO",
        classStage: [SS],
        trackName: "Science",
        defaultPeriodsPerWeek: 4,
        defaultMaxPeriodsPerDay: 2,
        defaultMaxConsecutive: 2,
    },
    {
        name: "Computer Studies",
        code: "CST",
        classStage: [JSS, SS],
        defaultPeriodsPerWeek: 2,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Further Mathematics",
        code: "FMT",
        classStage: [SS],
        trackName: "Science",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Agricultural Science",
        code: "AGR",
        classStage: [SS],
        trackName: "Science",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Technical Drawing",
        code: "TDR",
        classStage: [SS],
        trackName: "Science",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Literature in English",
        code: "LIT",
        classStage: [SS],
        trackName: "Arts",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Government",
        code: "GOV",
        classStage: [SS],
        trackName: "Arts",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "History",
        code: "HIS",
        classStage: [SS],
        trackName: "Arts",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Christian Religious Studies",
        code: "CRS",
        classStage: [SS],
        trackName: "Arts",
        defaultPeriodsPerWeek: 2,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Islamic Religious Studies",
        code: "IRS",
        classStage: [SS],
        trackName: "Arts",
        defaultPeriodsPerWeek: 2,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Accounting",
        code: "ACC",
        classStage: [SS],
        trackName: "Commercial",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Commerce",
        code: "COM",
        classStage: [SS],
        trackName: "Commercial",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Economics",
        code: "ECO",
        classStage: [SS],
        trackName: "Commercial",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Financial Accounting",
        code: "FAC",
        classStage: [SS],
        trackName: "Commercial",
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Insurance",
        code: "INS",
        classStage: [SS],
        trackName: "Commercial",
        defaultPeriodsPerWeek: 2,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Social Studies",
        code: "SOS",
        classStage: [JSS],
        defaultPeriodsPerWeek: 3,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
    {
        name: "Civic Education",
        code: "CVE",
        classStage: [JSS, SS],
        defaultPeriodsPerWeek: 2,
        defaultMaxPeriodsPerDay: 1,
        defaultMaxConsecutive: 1,
    },
];
export async function seedSubjects() {
    const { prisma } = await import("@/lib/prisma.js");
    await seedSubjectsWithClient(prisma);
}
export async function seedSubjectsWithClient(database) {
    const schools = await database.school.findMany({
        select: { id: true, name: true },
    });
    if (schools.length === 0) {
        console.log("No schools found. Create a school before seeding subjects.");
        return;
    }
    for (const school of schools) {
        const tracks = await database.academicTrack.findMany({
            where: { schoolId: school.id },
            select: { id: true, name: true, isActive: true },
        });
        const normalizeTrackName = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();
        const tracksByName = new Map(tracks.map((track) => [normalizeTrackName(track.name), track]));
        for (const name of DEFAULT_TRACKS) {
            const key = normalizeTrackName(name);
            if (tracksByName.has(key))
                continue;
            const track = await database.academicTrack.create({
                data: {
                    schoolId: school.id,
                    name,
                    isActive: true,
                    isDefault: true,
                    catalogueKey: name.toLowerCase(),
                },
                select: { id: true, name: true, isActive: true },
            });
            tracksByName.set(key, track);
            console.log(`Created missing default ${name} track for "${school.name}".`);
        }
        const existing = await database.subject.findMany({
            where: { schoolId: school.id },
        });
        const normalize = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();
        let createdCount = 0;
        let classifiedCount = 0;
        for (const definition of SUBJECTS) {
            const nameKey = normalize(definition.name);
            const codeKey = definition.code ? normalize(definition.code) : undefined;
            const nameMatches = existing.filter((subject) => normalize(subject.name) === nameKey);
            const codeMatches = codeKey
                ? existing.filter((subject) => subject.code !== null && normalize(subject.code) === codeKey)
                : [];
            const candidates = [
                ...new Map([...nameMatches, ...codeMatches].map((subject) => [
                    subject.id,
                    subject,
                ])).values(),
            ];
            if (candidates.length > 1 ||
                nameMatches.length > 1 ||
                (candidates.length === 1 && nameMatches.length === 0)) {
                console.warn(`Skipped seeded subject "${definition.name}" for "${school.name}" due to a name/code collision.`);
                continue;
            }
            const current = candidates[0];
            if (current) {
                const sameStage = current.classStage.length === definition.classStage.length &&
                    current.classStage.every((stage) => definition.classStage.includes(stage));
                if (!sameStage) {
                    console.warn(`Skipped seeded subject "${definition.name}" for "${school.name}" due to a stage mismatch.`);
                    continue;
                }
                if (definition.trackName) {
                    const track = tracksByName.get(normalizeTrackName(definition.trackName));
                    if (!track?.isActive) {
                        console.warn(`Skipped track assignment for "${definition.name}" in "${school.name}" because the ${definition.trackName} track is inactive.`);
                        continue;
                    }
                    if (current.academicTrackId === null) {
                        await database.subject.update({
                            where: { id: current.id },
                            data: { academicTrackId: track.id },
                        });
                        current.academicTrackId = track.id;
                        classifiedCount++;
                    }
                    else if (current.academicTrackId !== track.id) {
                        console.warn(`Preserved existing track assignment for "${definition.name}" in "${school.name}"; it differs from the seed classification.`);
                    }
                }
                else if (current.academicTrackId !== null) {
                    console.warn(`Preserved existing track assignment for general/JSS subject "${definition.name}" in "${school.name}".`);
                }
                continue;
            }
            let academicTrackId = null;
            if (definition.trackName) {
                const track = tracksByName.get(normalizeTrackName(definition.trackName));
                if (!track?.isActive) {
                    console.warn(`Skipped "${definition.name}" for "${school.name}" because the ${definition.trackName} track is inactive.`);
                    continue;
                }
                academicTrackId = track.id;
            }
            const { trackName: _trackName, ...subjectData } = definition;
            const created = await database.subject.create({
                data: {
                    ...subjectData,
                    schoolId: school.id,
                    academicTrackId,
                },
            });
            existing.push(created);
            createdCount++;
        }
        console.log(`Seeded ${createdCount} subject(s) and classified ${classifiedCount} existing subject(s) for "${school.name}".`);
    }
}
if (process.argv[1] &&
    /^subject\.seed\.(?:ts|js)$/.test(basename(process.argv[1]))) {
    seedSubjects()
        .catch((error) => {
        console.error("Failed to seed subjects:", error);
        process.exitCode = 1;
    })
        .finally(async () => {
        const { prisma } = await import("@/lib/prisma.js");
        await prisma.$disconnect();
    });
}
