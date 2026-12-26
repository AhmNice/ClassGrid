import { DAY_ORDER } from "./master-grid.types.js";
export const getScheduleRows = (data, schedule) => {
    const periodIds = new Set(schedule.periods.map((period) => period.id));
    const classes = data.classes.filter((timetableClass) => timetableClass.days.some((day) => day.entries.some((entry) => periodIds.has(entry.periodId))));
    const rows = [];
    for (const dayOfWeek of DAY_ORDER) {
        if (!schedule.applicableDays.includes(dayOfWeek))
            continue;
        for (const timetableClass of classes) {
            const day = timetableClass.days.find((item) => item.dayOfWeek === dayOfWeek);
            if (day)
                rows.push({ dayOfWeek, timetableClass, day });
        }
    }
    return rows;
};
export const groupRowsByDay = (rows) => {
    const groups = new Map();
    for (const row of rows) {
        const group = groups.get(row.dayOfWeek) ?? [];
        group.push(row);
        groups.set(row.dayOfWeek, group);
    }
    return groups;
};
