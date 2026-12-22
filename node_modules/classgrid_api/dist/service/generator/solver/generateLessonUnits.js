export const validateAssignments = ({ assignments, defaultMaxPeriodsPerDay, }) => {
    for (const assignment of assignments) {
        if (assignment.periodsPerWeek < 1) {
            throw new Error(`Assignment ${assignment.id} has invalid periodsPerWeek.`);
        }
        const maxPeriodsPerDay = assignment.maxPeriodsPerDay ?? defaultMaxPeriodsPerDay;
        if (assignment.requiresDoublePeriod && maxPeriodsPerDay < 2) {
            throw new Error(`Assignment ${assignment.id} requires a double period but its daily limit is less than 2.`);
        }
    }
};
export const generateLessonUnits = (assignments) => {
    const lessonUnits = [];
    for (const assignment of assignments) {
        let remainingPeriods = assignment.periodsPerWeek;
        if (assignment.requiresDoublePeriod) {
            if (remainingPeriods < 2) {
                throw new Error(`Assignment ${assignment.id} requires a double period but has fewer than 2 periods per week.`);
            }
            lessonUnits.push({
                id: `${assignment.id}-double`,
                assignmentId: assignment.id,
                subjectId: assignment.subjectId,
                duration: 2,
            });
            remainingPeriods -= 2;
        }
        for (let i = 0; i < remainingPeriods; i++) {
            lessonUnits.push({
                id: `${assignment.id}-single-${i}`,
                assignmentId: assignment.id,
                subjectId: assignment.subjectId,
                duration: 1,
            });
        }
    }
    return lessonUnits;
};
