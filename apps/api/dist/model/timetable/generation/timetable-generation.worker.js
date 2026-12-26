import { prisma } from "../../../lib/prisma.js";
import { timetableGenerationService } from "./timetable-generation.container.js";
const POLL_INTERVAL_MS = 1_000;
let isRunning = true;
const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const stop = () => {
    isRunning = false;
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
try {
    const recoveredJobs = await timetableGenerationService.requeueInterrupted();
    if (recoveredJobs > 0) {
        console.info(`Requeued ${recoveredJobs} interrupted generation job(s).`);
    }
    console.info("Timetable generation worker started.");
    while (isRunning) {
        try {
            const processed = await timetableGenerationService.processNext();
            if (!processed && isRunning)
                await delay(POLL_INTERVAL_MS);
        }
        catch (error) {
            console.error("Timetable generation worker poll failed:", error);
            if (isRunning)
                await delay(POLL_INTERVAL_MS);
        }
    }
}
finally {
    await prisma.$disconnect();
    console.info("Timetable generation worker stopped.");
}
