export const generateAvailableSlots = ({ days, periods, periodSchedules, }) => {
    const slots = [];
    for (const day of days) {
        const applicableSchedules = periodSchedules.filter((schedule) => schedule.isActive && schedule.applicableDays.includes(day));
        if (applicableSchedules.length > 1) {
            throw new Error(`Multiple active period schedules apply to ${day}.`);
        }
        const schedule = applicableSchedules[0];
        if (!schedule) {
            continue;
        }
        const availablePeriods = periods
            .filter((period) => period.isActive &&
            period.kind === "LESSON" &&
            period.periodScheduleId === schedule.scheduleId)
            .sort((a, b) => a.sequence - b.sequence);
        for (const period of availablePeriods) {
            slots.push({
                day,
                period: {
                    id: period.id,
                    name: period.name,
                    sequence: period.sequence,
                    startTime: period.startTime,
                    endTime: period.endTime,
                },
            });
        }
    }
    return slots;
};
