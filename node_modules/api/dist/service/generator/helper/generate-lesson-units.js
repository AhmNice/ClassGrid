export const generateLessonUnits = (assignments, defaultMaxPeriodsPerDay) => {
    const lessonUnits = [];
    const activeAssignments = assignments.filter((assignment) => assignment.isActive);
    for (const assignment of activeAssignments) {
        let remainingPeriods = assignment.periodsPerWeek;
        const maxPeriodsPerDay = assignment.maxPeriodsPerDay ?? defaultMaxPeriodsPerDay;
        if (assignment.requiresDoublePeriod) {
            lessonUnits.push({
                id: `${assignment.id}-double`,
                assignmentId: assignment.id,
                subjectId: assignment.subjectId,
                teacherId: assignment.teacherId,
                classArmId: assignment.classArmId,
                duration: 2,
                maxPeriodsPerDay,
                periodsPerWeek: assignment.periodsPerWeek,
                preferredTimeOfDay: assignment.preferredTimeOfDay,
                restrictedTimeOfDay: assignment.restrictedTimeOfDay,
            });
            remainingPeriods -= 2;
        }
        for (let i = 0; i < remainingPeriods; i++) {
            lessonUnits.push({
                id: `${assignment.id}-single-${i}`,
                assignmentId: assignment.id,
                subjectId: assignment.subjectId,
                teacherId: assignment.teacherId,
                classArmId: assignment.classArmId,
                duration: 1,
                maxPeriodsPerDay,
                periodsPerWeek: assignment.periodsPerWeek,
                preferredTimeOfDay: assignment.preferredTimeOfDay,
                restrictedTimeOfDay: assignment.restrictedTimeOfDay,
            });
        }
    }
    return lessonUnits;
};
