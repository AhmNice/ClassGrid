import { prisma } from "../../lib/prisma.js";
const toAcademicTrack = (track) => ({
    id: track.id,
    schoolId: track.schoolId,
    name: track.name,
    description: track.description,
    isActive: track.isActive,
    isDefault: track.isDefault,
    catalogueKey: track.catalogueKey,
    createdAt: track.createdAt,
    updatedAt: track.updatedAt,
    subjectIds: track.subjects.map(({ id }) => id),
    classArmIds: track.classArms.map(({ id }) => id),
});
const trackRelations = {
    subjects: { select: { id: true } },
    classArms: { select: { id: true } },
};
export class AcademicTrackRepo {
    async createAcademicTrack(schoolId, data) {
        const track = await prisma.academicTrack.create({
            data: { ...data, schoolId },
            include: trackRelations,
        });
        return toAcademicTrack(track);
    }
    async getAcademicTracks(schoolId, isActive) {
        const tracks = await prisma.academicTrack.findMany({
            where: { schoolId, ...(isActive === undefined ? {} : { isActive }) },
            include: trackRelations,
            orderBy: [{ isDefault: "desc" }, { name: "asc" }],
        });
        return tracks.map(toAcademicTrack);
    }
    async getAcademicTrackById(schoolId, id) {
        const track = await prisma.academicTrack.findFirst({
            where: { id, schoolId },
            include: trackRelations,
        });
        return track ? toAcademicTrack(track) : null;
    }
    async findAcademicTrackByName(schoolId, name, excludeId) {
        const track = await prisma.academicTrack.findFirst({
            where: {
                schoolId,
                name: { equals: name, mode: "insensitive" },
                ...(excludeId ? { NOT: { id: excludeId } } : {}),
            },
            include: trackRelations,
        });
        return track ? toAcademicTrack(track) : null;
    }
    async updateAcademicTrack(schoolId, id, data) {
        const result = await prisma.academicTrack.updateMany({
            where: { id, schoolId },
            data,
        });
        if (result.count === 0)
            return null;
        return await this.getAcademicTrackById(schoolId, id);
    }
    async replaceTrackSubjects(schoolId, id, subjectIds) {
        const uniqueSubjectIds = [...new Set(subjectIds)];
        return await prisma.$transaction(async (tx) => {
            const track = await tx.academicTrack.findFirst({
                where: { id, schoolId },
                select: { id: true, isActive: true },
            });
            if (!track)
                return "notFound";
            if (!track.isActive)
                return "inactiveTrack";
            const subjects = uniqueSubjectIds.length
                ? await tx.subject.findMany({
                    where: { schoolId, id: { in: uniqueSubjectIds } },
                    select: { id: true, classStage: true, academicTrackId: true },
                })
                : [];
            if (subjects.length !== uniqueSubjectIds.length ||
                subjects.some((subject) => subject.classStage.includes("JSS") ||
                    (subject.academicTrackId !== null &&
                        subject.academicTrackId !== id))) {
                return "invalidSubject";
            }
            await tx.subject.updateMany({
                where: { schoolId, academicTrackId: id },
                data: { academicTrackId: null },
            });
            if (uniqueSubjectIds.length) {
                await tx.subject.updateMany({
                    where: { schoolId, id: { in: uniqueSubjectIds } },
                    data: { academicTrackId: id },
                });
            }
            return "updated";
        });
    }
}
export const academicTrackRepo = new AcademicTrackRepo();
