export class TimetableTeacherConflictError extends Error {
  constructor() {
    super(
      "The new teacher already has a timetable entry in one of this assignment's slots.",
    );
    this.name = "TimetableTeacherConflictError";
  }
}
