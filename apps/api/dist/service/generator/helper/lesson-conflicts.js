const periodsOverlap = (first, second) => {
    return first.startTime < second.endTime && second.startTime < first.endTime;
};
const hasTimeOverlap = (firstLesson, secondLesson) => {
    if (firstLesson.day !== secondLesson.day) {
        return false;
    }
    return firstLesson.periods.some((firstPeriod) => secondLesson.periods.some((secondPeriod) => periodsOverlap(firstPeriod, secondPeriod)));
};
export const hasClassArmConflict = (placedLesson, otherLesson) => {
    return (placedLesson.lesson.classArmId === otherLesson.lesson.classArmId &&
        hasTimeOverlap(placedLesson, otherLesson));
};
export const hasTeacherConflict = (placedLesson, otherLesson) => {
    return (placedLesson.lesson.teacherId === otherLesson.lesson.teacherId &&
        hasTimeOverlap(placedLesson, otherLesson));
};
export const hasConflict = (placedLesson, otherLesson) => {
    return (hasClassArmConflict(placedLesson, otherLesson) ||
        hasTeacherConflict(placedLesson, otherLesson));
};
