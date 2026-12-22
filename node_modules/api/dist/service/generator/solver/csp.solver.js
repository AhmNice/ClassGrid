import { backtrack } from "./backtracking.js";
export class CspSolver {
    solve(input) {
        const timetable = [];
        const solved = backtrack({ ...input, timetable });
        return solved ? timetable : null;
    }
}
