import { ApiError } from "@/utils/errorHandler.js";
import { normalize } from "@/utils/cleaner.js";
import { Prisma } from "@/generated/prisma/client.js";
import type {
  ITimetableEntryCreate,
  ITimetableEntryResponse,
  ITimetableEntryUpdate,
  SaveEntriesPayload,
  SaveEntriesResult,
  TimetableEntryIssue,
} from "./timetable-entry.interface.js";
import type { ITimetableEntryRepo } from "./timetabel-entry.repo.js";
import type { ITimeTableRepo } from "../timetable.repo.js";
import { ITeacherAvailabilityRepo } from "@/model/teacher/availability/availability.repo.js";

export interface ITimetableEntryService {
  createEntry(
    data: ITimetableEntryCreate,
    resolvedAssignment: { classArmId: string; teacherId: string },
    schoolId: string,
  ): Promise<ITimetableEntryResponse>;
  saveEntries(
    payload: SaveEntriesPayload,
    schoolId: string,
  ): Promise<SaveEntriesResult>;
  updateEntry(
    entryId: string,
    data: ITimetableEntryUpdate,
  ): Promise<ITimetableEntryResponse>;
  deleteEntry(entryId: string): Promise<ITimetableEntryResponse>;
  assignRoom(entryId: string, roomId: string): Promise<ITimetableEntryResponse>;
  getWeeklyEntries(
    timetableId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getClassWeeklyEntries(
    timetableId: string,
    classArmId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getTeacherWeeklyEntries(
    timetableId: string,
    teacherId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
  getRoomWeeklyEntries(
    timetableId: string,
    roomId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]>;
}

/** Identifies a class's slot: one lesson per class per day and period. */
const classSlot = (e: {
  classArmId: string;
  dayOfWeek: string;
  periodId: string;
}) => `${e.classArmId}:${e.dayOfWeek}:${e.periodId}`;

/** Identifies a teacher's slot: one lesson per teacher per day and period. */
const teacherSlot = (e: {
  teacherId: string;
  dayOfWeek: string;
  periodId: string;
}) => `${e.teacherId}:${e.dayOfWeek}:${e.periodId}`;

const classArmLabel = (entry: ITimetableEntryResponse): string =>
  [entry.assignment.classArm.classLevel?.name, entry.assignment.classArm.name]
    .filter(Boolean)
    .join(" ");

export class TimetableEntryService implements ITimetableEntryService {
  constructor(
    private readonly repo: ITimetableEntryRepo,
    private readonly timetableRepo: ITimeTableRepo,
    private readonly availabilityRepo: ITeacherAvailabilityRepo,
  ) {}

  private async ensureTimetable(timetableId: string): Promise<void> {
    const timetable = await this.timetableRepo.findById(timetableId);
    if (!timetable) throw new ApiError(404, "Timetable not found");
  }

  private async ensureDraftTimetable(timetableId: string): Promise<void> {
    const timetable = await this.timetableRepo.findById(timetableId);
    if (!timetable) throw new ApiError(404, "Timetable not found");
    if (timetable.status !== "DRAFT") {
      throw new ApiError(409, "Only draft timetables can be modified");
    }
  }

  private ensureWeeklyLimit(
    assignmentId: string,
    periodsPerWeek: number,
    scheduledCount: number,
    additions = 1,
    slot?: Pick<ITimetableEntryCreate, "dayOfWeek" | "periodId">,
  ): void {
    if (scheduledCount + additions > periodsPerWeek) {
      throw new ApiError(
        409,
        `This subject already has its maximum of ${periodsPerWeek} lessons per week`,
        [],
        {
          type: "ERROR",
          assignmentId,
          scheduled: scheduledCount,
          maximum: periodsPerWeek,
          ...slot,
        },
      );
    }
  }

  private async ensureDraftEntry(entryId: string): Promise<void> {
    const entry = await this.repo.findById(entryId);
    if (!entry) throw new ApiError(404, "Timetable entry not found");
    await this.ensureDraftTimetable(entry.timetableId);
  }

  private handleDbClashError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target = String(error.meta?.target ?? "");
      if (target.includes("uq_entry_class_clash")) {
        throw new ApiError(409, "Class cannot have two lessons in one slot");
      }
      if (target.includes("uq_entry_teacher_clash")) {
        throw new ApiError(409, "Teacher cannot teach two lessons in one slot");
      }
      if (target.includes("uq_entry_room_clash")) {
        throw new ApiError(409, "Room cannot host two lessons in one slot");
      }
    }
    throw error;
  }

  /** Throws 409 if the teacher is marked unavailable for the slot. */
  private async ensureTeacherAvailable(
    teacherId: string,
    dayOfWeek: ITimetableEntryCreate["dayOfWeek"],
    periodId: string,
  ): Promise<void> {
    const availability = await this.availabilityRepo.checkAvailability(
      teacherId,
      dayOfWeek,
      periodId,
    );
    if (availability && availability.status === "UNAVAILABLE") {
      throw new ApiError(
        409,
        "Teacher is marked unavailable during this period slot",
        [],
        {
          type: "ERROR",
          teacherId,
          dayOfWeek,
          periodId,
        },
      );
    }
  }
  /**
   * Create entry resolving classArmId and teacherId securely from the Teaching Assignment.
   */
  async createEntry(
    data: ITimetableEntryCreate,
    resolvedAssignment: { classArmId: string; teacherId: string },
    schoolId: string,
  ): Promise<ITimetableEntryResponse> {
    const cleanData = normalize(data) as ITimetableEntryCreate;
    if (
      !cleanData.timetableId ||
      !cleanData.periodId ||
      !cleanData.assignmentId ||
      !cleanData.dayOfWeek ||
      !schoolId
    ) {
      throw new ApiError(422, "Required timetable entry fields are missing");
    }

    await this.ensureDraftTimetable(cleanData.timetableId);

    const assignment = (
      await this.repo.resolveAssignments([cleanData.assignmentId])
    )[0];
    if (!assignment) {
      throw new ApiError(422, "Unknown teaching assignment");
    }

    const scheduledCount = (
      await this.repo.getWeeklyEntries(cleanData.timetableId, schoolId)
    ).filter((entry) => entry.assignmentId === cleanData.assignmentId).length;
    this.ensureWeeklyLimit(
      cleanData.assignmentId,
      assignment.periodsPerWeek,
      scheduledCount,
      1,
      cleanData,
    );
    // Use the resolved teacher, never the one in the request body.
    await this.ensureTeacherAvailable(
      resolvedAssignment.teacherId,
      cleanData.dayOfWeek,
      cleanData.periodId,
    );

    try {
      return await this.repo.create({
        ...cleanData,
        classArmId: resolvedAssignment.classArmId,
        teacherId: resolvedAssignment.teacherId,
      });
    } catch (error) {
      this.handleDbClashError(error);
    }
  }

  /**
   * Replaces the lessons of the given class arms with `entries`, atomically.
   *
   * - "save"  : rejects clashes AND teachers marked unavailable.
   * - "draft" : rejects clashes only (the DB constraints enforce them anyway),
   *             and skips the soft availability rule.
   *
   * Room, note and lock state are preserved for slots whose assignment did
   * not change. Locked lessons cannot be changed or removed.
   */
  async saveEntries(
    payload: SaveEntriesPayload,
    schoolId: string,
  ): Promise<SaveEntriesResult> {
    const { mode, timetableId, added, removed } = normalize(payload);

    if (mode !== "save" && mode !== "draft") {
      throw new ApiError(422, "mode must be 'save' or 'draft'");
    }
    if (!timetableId) throw new ApiError(422, "timetableId is required");
    if (!Array.isArray(added) || !Array.isArray(removed)) {
      throw new ApiError(422, "added and removed must be lists");
    }
    if (added.length === 0 && removed.length === 0) {
      throw new ApiError(400, "Nothing to save");
    }

    // Structural checks (no database).
    const addedClassSlots = new Set<string>();
    for (const e of added) {
      if (!e.dayOfWeek || !e.periodId || !e.assignmentId || !e.classArmId) {
        throw new ApiError(422, "Required timetable entry fields are missing");
      }
      if (e.timetableId !== timetableId) {
        throw new ApiError(422, "All entries must belong to this timetable");
      }
      const key = classSlot(e);
      if (addedClassSlots.has(key)) {
        throw new ApiError(409, "Class cannot have two lessons in one slot");
      }
      addedClassSlots.add(key);
    }
    for (const r of removed) {
      if (!r.dayOfWeek || !r.periodId || !r.classArmId) {
        throw new ApiError(422, "Removed slots need day, period and class arm");
      }
    }

    await this.ensureDraftTimetable(timetableId);

    // Derive teacherId from the assignment; ignore the client's value.
    const assignments = new Map(
      (
        await this.repo.resolveAssignments([
          ...new Set(added.map((e) => e.assignmentId)),
        ])
      ).map((a) => [a.id, a]),
    );
    const classLabels = new Map(
      [...assignments.values()].map((assignment) => [
        assignment.classArmId,
        [assignment.classArm.classLevel.name, assignment.classArm.name]
          .filter(Boolean)
          .join(" "),
      ]),
    );

    const rows: ITimetableEntryCreate[] = added.map((e) => {
      const a = assignments.get(e.assignmentId);
      if (!a) throw new ApiError(422, "Unknown teaching assignment");
      if (a.classArmId !== e.classArmId) {
        throw new ApiError(
          422,
          "Teaching assignment does not belong to this class arm",
        );
      }
      return {
        timetableId,
        dayOfWeek: e.dayOfWeek,
        periodId: e.periodId,
        assignmentId: e.assignmentId,
        teacherId: a.teacherId,
        classArmId: e.classArmId,
        roomId: null,
        isLocked: false,
        note: null,
      };
    });
    const issues: TimetableEntryIssue[] = [];

    // A teacher can't be in two classes at once, even inside the payload.
    const teacherSlots = new Set<string>();
    for (const r of rows) {
      const key = teacherSlot(r);
      if (teacherSlots.has(key)) {
        const conflicting = rows.find(
          (candidate) => candidate !== r && teacherSlot(candidate) === key,
        );
        issues.push({
          type: "CONFLICT",
          conflictType: "TEACHER",
          dayOfWeek: r.dayOfWeek,
          periodId: r.periodId,
          classArmId: r.classArmId,
          message: `Teacher cannot teach ${classLabels.get(conflicting?.classArmId ?? "") ?? "two classes"} and ${classLabels.get(r.classArmId) ?? "another class"} in one slot`,
          conflictingClassArmId: conflicting?.classArmId,
          conflictingClass: conflicting
            ? classLabels.get(conflicting.classArmId)
            : undefined,
        });
      }
      teacherSlots.add(key);
    }

    // Soft rule: only enforced for "save", not for drafts.
    if (mode === "save") {
      const availableRows: ITimetableEntryCreate[] = [];
      await Promise.all(
        rows.map(async (r) => {
          const availability = await this.availabilityRepo.checkAvailability(
            r.teacherId,
            r.dayOfWeek,
            r.periodId,
          );
          if (availability?.status === "UNAVAILABLE") {
            issues.push({
              type: "ERROR",
              dayOfWeek: r.dayOfWeek,
              periodId: r.periodId,
              classArmId: r.classArmId,
              message: "Teacher is marked unavailable during this period slot",
            });
            return;
          }
          availableRows.push(r);
        }),
      );
      rows.splice(0, rows.length, ...availableRows);
    }

    try {
      const saved = await this.repo.transaction(async (tx) => {
        // 1. Locked lessons can't be removed or replaced.
        const existing = await tx.findBySlots(timetableId, removed);
        const removable = removed.filter((slot) => {
          const locked = existing.find(
            (entry) =>
              entry.dayOfWeek === slot.dayOfWeek &&
              entry.periodId === slot.periodId &&
              entry.classArmId === slot.classArmId &&
              entry.isLocked,
          );
          if (locked) {
            issues.push({
              type: "CONFLICT",
              conflictType: "CLASS",
              dayOfWeek: slot.dayOfWeek,
              periodId: slot.periodId,
              classArmId: slot.classArmId,
              message: "A locked lesson cannot be changed or removed",
              conflictingClass: classArmLabel(locked),
              conflictingClassArmId: locked.classArmId,
            });
            return false;
          }
          return true;
        });

        // 2. Remove first. Removing a slot that is already empty is fine.
        await tx.deleteBySlots(timetableId, removable);

        // 3. With removals applied, anything left is a real teacher clash.
        const additionsByAssignment = new Map<string, number>();
        for (const row of rows) {
          additionsByAssignment.set(
            row.assignmentId,
            (additionsByAssignment.get(row.assignmentId) ?? 0) + 1,
          );
        }
        const currentEntries = await tx.getWeeklyEntries(timetableId, schoolId);
        for (const [assignmentId, additions] of additionsByAssignment) {
          const assignment = assignments.get(assignmentId);
          if (!assignment) continue;
          const scheduledCount = currentEntries.filter(
            (entry) => entry.assignmentId === assignmentId,
          ).length;
          const firstAdded = rows.find(
            (row) => row.assignmentId === assignmentId,
          );
          this.ensureWeeklyLimit(
            assignmentId,
            assignment.periodsPerWeek,
            scheduledCount,
            additions,
            firstAdded,
          );
        }

        const classConflicts = await Promise.all(
          rows.map(async (r) => {
            const entries = await tx.getEntriesByDayAndPeriod(
              timetableId,
              r.dayOfWeek,
              r.periodId,
            );
            return {
              row: r,
              conflict: entries.find(
                (entry) => entry.classArmId === r.classArmId,
              ),
            };
          }),
        );
        const classClash = classConflicts.find(
          (item) => item.conflict,
        )?.conflict;
        const classClashRow = classConflicts.find((item) => item.conflict)?.row;
        if (classClash && classClashRow) {
          issues.push({
            type: "CONFLICT",
            conflictType: "CLASS",
            dayOfWeek: classClashRow.dayOfWeek,
            periodId: classClashRow.periodId,
            classArmId: classClashRow.classArmId,
            message: `${classArmLabel(classClash)} cannot have two lessons in one slot`,
            conflictingClassArmId: classClash.classArmId,
            conflictingClass: classArmLabel(classClash),
          });
        }

        const conflicts = await Promise.all(
          rows.map((r) =>
            tx.findTeacherConflicts(
              timetableId,
              r.teacherId,
              r.dayOfWeek,
              r.periodId,
            ),
          ),
        );
        const clashes = conflicts.flat();
        for (const clash of clashes) {
          const where = [
            clash.assignment.classArm.classLevel?.name,
            clash.assignment.classArm.name,
          ]
            .filter(Boolean)
            .join(" ");
          const proposed = rows.find(
            (row) =>
              row.teacherId === clash.teacherId &&
              row.dayOfWeek === clash.dayOfWeek &&
              row.periodId === clash.periodId,
          );
          if (proposed) {
            issues.push({
              type: "CONFLICT",
              conflictType: "TEACHER",
              dayOfWeek: clash.dayOfWeek,
              periodId: clash.periodId,
              classArmId: proposed.classArmId,
              message: `Teacher is already teaching ${where} and cannot teach ${classLabels.get(proposed.classArmId) ?? "another class"} in that slot`,
              conflictingClassArmId: clash.classArmId,
              conflictingClass: classArmLabel(clash),
            });
          }
        }

        // 4. Insert. The uq_entry_* constraints catch races and occupied slots.
        const rejected = new Set(
          issues.map(
            (issue) =>
              `${issue.classArmId}:${issue.dayOfWeek}:${issue.periodId}`,
          ),
        );
        const saved: ITimetableEntryResponse[] = [];
        for (const row of rows) {
          if (
            rejected.has(`${row.classArmId}:${row.dayOfWeek}:${row.periodId}`)
          ) {
            continue;
          }
          try {
            saved.push(...(await tx.createMany([row])));
          } catch (error) {
            if (
              error instanceof Prisma.PrismaClientKnownRequestError &&
              error.code === "P2002"
            ) {
              const target = String(error.meta?.target ?? "");
              const conflictType = target.includes("teacher")
                ? "TEACHER"
                : target.includes("room")
                  ? "ROOM"
                  : "CLASS";
              issues.push({
                type: "CONFLICT",
                conflictType,
                dayOfWeek: row.dayOfWeek,
                periodId: row.periodId,
                classArmId: row.classArmId,
                message: `Could not save ${classLabels.get(row.classArmId) ?? "class"} because of a ${conflictType.toLowerCase()} clash`,
              });
              continue;
            }
            throw error;
          }
        }
        return saved;
      });
      return { saved, issues };
    } catch (error) {
      this.handleDbClashError(error);
    }
  }

  async updateEntry(
    entryId: string,
    data: ITimetableEntryUpdate,
  ): Promise<ITimetableEntryResponse> {
    const cleanData = normalize(data) as ITimetableEntryUpdate;
    if (Object.keys(cleanData).length === 0) {
      throw new ApiError(400, "At least one field is required");
    }

    await this.ensureDraftEntry(entryId);

    try {
      return await this.repo.update(entryId, cleanData);
    } catch (error) {
      this.handleDbClashError(error);
    }
  }

  async deleteEntry(entryId: string): Promise<ITimetableEntryResponse> {
    await this.ensureDraftEntry(entryId);
    return this.repo.delete(entryId);
  }

  async assignRoom(
    entryId: string,
    roomId: string,
  ): Promise<ITimetableEntryResponse> {
    if (!roomId || !roomId.trim()) {
      throw new ApiError(422, "Room ID cannot be empty");
    }
    await this.ensureDraftEntry(entryId);
    try {
      return await this.repo.update(entryId, { roomId: roomId.trim() });
    } catch (error) {
      this.handleDbClashError(error);
    }
  }

  async getWeeklyEntries(
    timetableId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    await this.ensureTimetable(timetableId);
    return this.repo.getWeeklyEntries(timetableId, schoolId);
  }

  async getClassWeeklyEntries(
    timetableId: string,
    classArmId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    await this.ensureTimetable(timetableId);
    return this.repo.getClassWeeklyEntries(timetableId, classArmId, schoolId);
  }

  async getTeacherWeeklyEntries(
    timetableId: string,
    teacherId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    await this.ensureTimetable(timetableId);
    return this.repo.getTeacherWeeklyEntries(timetableId, teacherId, schoolId);
  }

  async getRoomWeeklyEntries(
    timetableId: string,
    roomId: string,
    schoolId: string,
  ): Promise<ITimetableEntryResponse[]> {
    await this.ensureTimetable(timetableId);
    return this.repo.getRoomWeeklyEntries(timetableId, roomId, schoolId);
  }
}
