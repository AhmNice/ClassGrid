import type {
  IPlacedLesson,
  ISlot,
} from "@/service/generator/generator.types.js";
import { checkSubjectRestriction } from "../../helper/checkRestriction.js";

describe("checkSubjectRestriction", () => {
  const settings = {
    morningStartTime: "08:00",
    afternoonStartTime: "12:00",
  };

  const period = (
    id: string,
    startTime: string,
    endTime: string,
  ): ISlot["period"] => ({
    id,
    name: id,
    sequence: Number(id),
    startTime,
    endTime,
  });

  const candidate = (
    restrictedTimeOfDay: IPlacedLesson["lesson"]["restrictedTimeOfDay"],
    periods: ISlot["period"][],
  ): IPlacedLesson => ({
    lesson: {
      id: "lesson-1",
      assignmentId: "assignment-1",
      subjectId: "subject-1",
      teacherId: "teacher-1",
      classArmId: "class-arm-1",
      duration: periods.length === 2 ? 2 : 1,
      maxPeriodsPerDay: 2,
      periodsPerWeek: 2,
      preferredTimeOfDay: null,
      restrictedTimeOfDay,
    },
    day: "MONDAY",
    periods,
  });

  it("allows any non-empty period with no restriction", () => {
    expect(
      checkSubjectRestriction(
        candidate("NONE", [period("1", "13:00", "14:00")]),
        settings,
      ),
    ).toBe(true);
  });

  it("accepts morning periods entirely within morning", () => {
    expect(
      checkSubjectRestriction(
        candidate("MORNING", [period("1", "09:00", "10:00")]),
        settings,
      ),
    ).toBe(true);
  });

  it("rejects afternoon periods for a morning restriction", () => {
    expect(
      checkSubjectRestriction(
        candidate("MORNING", [period("1", "13:00", "14:00")]),
        settings,
      ),
    ).toBe(false);
  });

  it("accepts afternoon periods entirely within afternoon", () => {
    expect(
      checkSubjectRestriction(
        candidate("AFTERNOON", [period("1", "13:00", "14:00")]),
        settings,
      ),
    ).toBe(true);
  });

  it("rejects morning periods for an afternoon restriction", () => {
    expect(
      checkSubjectRestriction(
        candidate("AFTERNOON", [period("1", "09:00", "10:00")]),
        settings,
      ),
    ).toBe(false);
  });

  it.each(["MORNING", "AFTERNOON"] as const)(
    "rejects a period crossing the boundary for %s restriction",
    (restriction) => {
      expect(
        checkSubjectRestriction(
          candidate(restriction, [period("1", "11:00", "13:00")]),
          settings,
        ),
      ).toBe(false);
    },
  );

  it("checks every period in a double placement", () => {
    expect(
      checkSubjectRestriction(
        candidate("MORNING", [
          period("1", "09:00", "10:00"),
          period("2", "13:00", "14:00"),
        ]),
        settings,
      ),
    ).toBe(false);
  });

  it("rejects candidates with no periods", () => {
    expect(checkSubjectRestriction(candidate("NONE", []), settings)).toBe(
      false,
    );
  });
});
