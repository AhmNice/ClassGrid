import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";
dayjs.extend(utc);
dayjs.extend(timezone);
export function parseTimeMinutes(value) {
    const match = /^(\d{2}):(\d{2})$/.exec(value);
    if (!match)
        return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59)
        return null;
    return hours * 60 + minutes;
}
export function groupUpcomingLessons(classArms, entries, currentTime) {
    const nowMinutes = parseTimeMinutes(currentTime);
    const byArm = new Map();
    for (const entry of entries) {
        const group = byArm.get(entry.classArmId) ?? [];
        group.push(entry);
        byArm.set(entry.classArmId, group);
    }
    return classArms.map((classArm) => {
        const armEntries = (byArm.get(classArm.id) ?? [])
            .filter((entry) => entry.kind === "LESSON")
            .map((entry) => ({
            entry,
            start: parseTimeMinutes(entry.startTime),
            end: parseTimeMinutes(entry.endTime),
        }))
            .filter((item) => item.start !== null && item.end !== null && item.end > item.start);
        const lessons = nowMinutes === null
            ? []
            : armEntries
                .filter(({ end }) => end > nowMinutes)
                .sort((a, b) => a.start - b.start ||
                a.end - b.end ||
                a.entry.id.localeCompare(b.entry.id))
                .slice(0, 4)
                .map(({ entry, start }) => ({
                id: entry.id,
                startTime: entry.startTime,
                endTime: entry.endTime,
                subjectName: entry.subjectName,
                teacherName: entry.teacherName,
                roomName: entry.roomName,
                status: start <= nowMinutes
                    ? "IN_PROGRESS"
                    : "UPCOMING",
            }));
        return {
            id: classArm.id,
            name: `${classArm.classLevelName} ${classArm.name}`,
            status: lessons.length > 0
                ? "READY"
                : armEntries.length > 0
                    ? "NO_REMAINING_LESSONS"
                    : "NO_LESSONS_TODAY",
            lessons,
        };
    });
}
export function buildNextRefreshAt(entries, clock) {
    const nowMinutes = parseTimeMinutes(clock.time);
    const nextBoundary = entries
        .filter((entry) => entry.kind === "LESSON")
        .flatMap((entry) => [entry.startTime, entry.endTime])
        .map(parseTimeMinutes)
        .filter((minute) => minute !== null)
        .filter((minute) => nowMinutes !== null && minute > nowMinutes)
        .sort((a, b) => a - b)[0];
    if (nextBoundary === undefined)
        return clock.nextMidnight.toISOString();
    return dayjs(clock.now)
        .tz(clock.timeZone)
        .startOf("day")
        .add(nextBoundary, "minute")
        .toDate()
        .toISOString();
}
