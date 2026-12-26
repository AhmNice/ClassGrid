import { DEFAULT_TIME_OF_DAY_SETTINGS, } from "../generator.types.js";
import { createPlacedLesson, filterDomain, isValidPlacement, } from "../helper/generator.helper.js";
import { calculateDistributionGain, calculatePeriodDistributionGain, } from "../optimization/scoring.js";
import { countGaps } from "../helper/count.js";
import { calculateTimeOfDayPreference, countPreferredPeriods, } from "../constraints/soft.constraints.js";
import { checkGenerationDeadline } from "../generator-error.js";
/**
 * Computes the degree heuristic for a lesson domain: how many other remaining
 * lessons share the same teacher or class arm (and thus compete for slots).
 */
export const calculateDegree = (domain, remainingDomains) => {
    let degree = 0;
    for (const rDomain of remainingDomains) {
        // Skip comparing the lesson against itself.
        if (domain.lesson.id === rDomain.lesson.id) {
            continue;
        }
        // Shared teacher or class arm creates a resource contention edge.
        if (rDomain.lesson.teacherId === domain.lesson.teacherId ||
            rDomain.lesson.classArmId === domain.lesson.classArmId) {
            degree++;
        }
    }
    return degree;
};
/**
 * Selects the next unplaced lesson domain to branch on using Minimum Remaining
 * Values (MRV), breaking ties with the highest degree heuristic.
 *
 * Returns `null` if there are no domains left or if any domain has zero valid
 * slots (indicating an immediate dead end / conflict).
 */
export const selectNextLesson = (domains) => {
    if (domains.length === 0)
        return null;
    // Fail fast if any domain has already lost all candidate slots.
    const isEmpty = domains.some((domain) => domain.slots.length === 0);
    if (isEmpty)
        return null;
    let minDomain = domains[0];
    for (const domain of domains) {
        if (!minDomain)
            return domain;
        // Fewer remaining slots means tighter constraints; schedule that lesson first.
        if (domain.slots.length < minDomain.slots.length) {
            minDomain = domain;
        }
        else if (domain.slots.length === minDomain.slots.length) {
            // Break ties by choosing the lesson that constrains more peer lessons.
            const degree = calculateDegree(domain, domains);
            const minDegree = calculateDegree(minDomain, domains);
            if (degree > minDegree) {
                minDomain = domain;
            }
        }
    }
    return minDomain;
};
/**
 * Orders a lesson's candidate slots using Least Constraining Value (LCV) first,
 * then ranks ties by teacher preference, day-spread gain, and fewer gaps.
 */
export const orderValues = ({ domain, remainingDomains, timetable, availableSlots, maxConsecutivePeriods, maxTeacherPeriodsPerWeek, teacherAvailability, timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS, deadline, }) => {
    const scoredSlots = [];
    for (const slot of domain.slots) {
        checkGenerationDeadline(deadline);
        // Tentatively place the lesson to measure downstream constraint and quality impact.
        const placedLesson = createPlacedLesson(domain, slot);
        if (!isValidPlacement({
            candidate: placedLesson,
            timetable,
            maxConsecutivePeriods,
            maxTeacherPeriodsPerWeek,
            teacherAvailability,
            timeOfDaySettings,
        })) {
            continue;
        }
        const updatedTimetable = [...timetable, placedLesson];
        // Prune slots in remaining domains that would violate hard constraints if placed.
        const filteredDomains = remainingDomains.map((remainingDomain) => {
            checkGenerationDeadline(deadline);
            return filterDomain({
                domain: remainingDomain,
                timetable: updatedTimetable,
                maxConsecutivePeriods,
                maxTeacherPeriodsPerWeek,
                teacherAvailability,
                timeOfDaySettings,
                deadline,
            });
        });
        checkGenerationDeadline(deadline);
        if (filteredDomains.some((filteredDomain) => filteredDomain.slots.length === 0)) {
            continue;
        }
        // Total slots eliminated across remaining domains (lower = less constraining).
        const removedSlots = remainingDomains.reduce((total, remainingDomain, index) => {
            const filteredDomain = filteredDomains[index];
            return (total +
                remainingDomain.slots.length -
                (filteredDomain?.slots.length ?? 0));
        }, 0);
        const preferredTimeScore = calculateTimeOfDayPreference({
            preferredTimeOfDay: placedLesson.lesson.preferredTimeOfDay,
            periods: placedLesson.periods,
            settings: timeOfDaySettings,
        });
        const preferredScore = countPreferredPeriods({
            availability: teacherAvailability,
            teacherId: placedLesson.lesson.teacherId,
            day: placedLesson.day,
            periodIds: placedLesson.periods.map((period) => period.id),
        });
        const gapCount = countGaps(updatedTimetable, availableSlots);
        const distributionGain = calculateDistributionGain(timetable, placedLesson);
        const periodDistributionGain = calculatePeriodDistributionGain(timetable, placedLesson);
        scoredSlots.push({
            slot,
            remainingDomains: filteredDomains,
            score: removedSlots,
            distributionGain,
            gapCount,
            preferredScore,
            preferredTimeScore,
            periodDistributionGain,
            timeOfDaySettings,
        });
    }
    // Sort ascending on removedSlots and gapCount (lower is better),
    // and descending on preferredScore and distributionGain (higher is better).
    // Break ties by preferredTimeScore (higher is better) and periodDistributionGain (higher is better).
    //
    checkGenerationDeadline(deadline);
    return scoredSlots
        .sort((a, b) => a.score - b.score ||
        b.preferredTimeScore - a.preferredTimeScore ||
        b.preferredScore - a.preferredScore ||
        b.distributionGain - a.distributionGain ||
        b.periodDistributionGain - a.periodDistributionGain ||
        a.gapCount - b.gapCount)
        .map(({ slot, remainingDomains }) => ({ slot, remainingDomains }));
};
