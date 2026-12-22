export const isSubjectCompatibleWithClassArm = (classStage, armTrackId, subjectStages, subjectTrackId) => {
    if (!subjectStages.includes(classStage))
        return false;
    if (classStage === "JSS")
        return true;
    return subjectTrackId === null || armTrackId === subjectTrackId;
};
export const getSubjectCompatibilityIssue = (classStage, armTrackId, subjectStages, subjectTrackId, isOffered) => {
    if (!subjectStages.includes(classStage)) {
        return "Subject is not offered for this class stage";
    }
    if (!isOffered)
        return "Subject is no longer offered by this class level";
    if (classStage === "SS" &&
        subjectTrackId !== null &&
        armTrackId !== subjectTrackId) {
        return "Subject belongs to a different academic track";
    }
    return null;
};
