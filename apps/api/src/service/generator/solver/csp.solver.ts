import type { IPlacedLesson } from "@/service/generator/generator.types.js";
import { backtrack, type BacktrackInput } from "./backtracking.js";

export class CspSolver {
  solve(input: Omit<BacktrackInput, "timetable">): IPlacedLesson[] | null {
    const timetable: IPlacedLesson[] = [];

    const solved = backtrack({ ...input, timetable });

    return solved ? timetable : null;
  }
}
