export class GeneratorInputError extends Error {
    constructor(message) {
        super(message);
        this.name = "GeneratorInputError";
    }
}
export const MAX_GENERATION_EXECUTION_TIME_MS = 2 * 60 * 1_000;
export class GeneratorTimeoutError extends Error {
    constructor() {
        super("Timetable generation exceeded its 2-minute execution limit.");
        this.name = "GeneratorTimeoutError";
    }
}
export const checkGenerationDeadline = (deadline) => {
    if (deadline !== undefined && Date.now() >= deadline) {
        throw new GeneratorTimeoutError();
    }
};
