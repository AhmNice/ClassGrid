import { useCallback, useMemo, useState } from "react";
import type { LessonData } from "./class-view/LessonCell.tsx";
import type { DayOfWeek } from "../../interface/schedule.interface.ts";

export type Entries = Record<string, LessonData>;
export type EntriesByArm = Record<string, Entries>;

const EMPTY: Entries = {};

/* -------------------------------- types ---------------------------------- */

export interface ChangeSummary {
  added: number;
  removed: number;
  changed: number;
  total: number;
  dirtyArmIds: string[];
}

/** An entry to send to the API as "create or update". */
export interface AddedEntry {
  classArmId: string;
  dayOfWeek: DayOfWeek;
  periodId: string;
  assignmentId: string;
  teacherId: string;
}

/** An entry to send to the API as "delete" — identified by natural key. */
export interface RemovedEntry {
  classArmId: string;
  dayOfWeek: DayOfWeek;
  periodId: string;
}

/** Full diff of working vs. saved baseline. */
export interface EntriesDiff {
  added: AddedEntry[];
  removed: RemovedEntry[];
}

/* ------------------------------- helpers --------------------------------- */

/** Split a "DAY:periodId" slot key into its parts. */
const splitSlotKey = (
  key: string,
): { dayOfWeek: DayOfWeek; periodId: string } => {
  const i = key.indexOf(":");
  return {
    dayOfWeek: key.slice(0, i) as DayOfWeek,
    periodId: key.slice(i + 1),
  };
};

/**
 * Diff a single arm's saved vs. working entries into API-ready added/removed
 * arrays. A slot whose assignment changed is emitted as BOTH a remove (old
 * row) and an add (new row), so the server never has to infer update-in-place
 * from a natural-key collision.
 */
const diffArm = (
  saved: Entries,
  working: Entries,
  classArmId: string,
): { added: AddedEntry[]; removed: RemovedEntry[] } => {
  const added: AddedEntry[] = [];
  const removed: RemovedEntry[] = [];

  for (const [key, entry] of Object.entries(working)) {
    const { dayOfWeek, periodId } = splitSlotKey(key);
    const prev = saved[key];

    if (!prev) {
      added.push({
        classArmId,
        dayOfWeek,
        periodId,
        assignmentId: entry.assignmentId,
        teacherId: entry.teacherId,
      });
    } else if (prev.assignmentId !== entry.assignmentId) {
      removed.push({ classArmId, dayOfWeek, periodId });
      added.push({
        classArmId,
        dayOfWeek,
        periodId,
        assignmentId: entry.assignmentId,
        teacherId: entry.teacherId,
      });
    }
  }

  for (const key of Object.keys(saved)) {
    if (!working[key]) {
      const { dayOfWeek, periodId } = splitSlotKey(key);
      removed.push({ classArmId, dayOfWeek, periodId });
    }
  }

  return { added, removed };
};

/* -------------------------------- hook ----------------------------------- */

export const useEntriesEditor = (classArmId: string) => {
  const [saved, setSaved] = useState<EntriesByArm>({});
  const [working, setWorking] = useState<EntriesByArm>({});

  const entries = working[classArmId] ?? EMPTY;

  const setEntry = useCallback(
    (key: string, entry: LessonData) => {
      if (!classArmId) return;
      setWorking((prev) => ({
        ...prev,
        [classArmId]: { ...(prev[classArmId] ?? EMPTY), [key]: entry },
      }));
    },
    [classArmId],
  );

  const removeEntryById = useCallback(
    (entryId: string) => {
      if (!classArmId) return;
      setWorking((prev) => {
        const next = { ...(prev[classArmId] ?? EMPTY) };
        for (const key of Object.keys(next)) {
          if (next[key].id === entryId) delete next[key];
        }
        return { ...prev, [classArmId]: next };
      });
    },
    [classArmId],
  );

  /** Load an arm's entries from the API as the new saved baseline. */
  const hydrate = useCallback((armId: string, loaded: Entries) => {
    setSaved((prev) => ({ ...prev, [armId]: loaded }));
    setWorking((prev) => ({ ...prev, [armId]: loaded }));
  }, []);

  /** Call after a successful save, with the snapshot that was sent. */
  const commit = useCallback((snapshot: EntriesByArm) => {
    setSaved(snapshot);
  }, []);

  /** Throw away all unsaved edits. */
  const discard = useCallback(() => {
    setWorking(saved);
  }, [saved]);

  /** Replace the working copy (e.g. from an offline draft). Baseline untouched. */
  const restore = useCallback((arms: EntriesByArm) => {
    setWorking(arms);
  }, []);

  /* --------------------------- changes summary --------------------------- */

  const changes = useMemo<ChangeSummary>(() => {
    const armIds = new Set([...Object.keys(saved), ...Object.keys(working)]);
    let added = 0;
    let removed = 0;
    let changed = 0;
    const dirtyArmIds: string[] = [];

    for (const armId of armIds) {
      const savedArm = saved[armId] ?? EMPTY;
      const workingArm = working[armId] ?? EMPTY;

      let armChanged = 0;

      for (const key of Object.keys(workingArm)) {
        if (!savedArm[key]) {
          added++;
          armChanged++;
        } else if (
          savedArm[key].assignmentId !== workingArm[key].assignmentId
        ) {
          changed++;
          armChanged++;
        }
      }
      for (const key of Object.keys(savedArm)) {
        if (!workingArm[key]) {
          removed++;
          armChanged++;
        }
      }

      if (armChanged > 0) dirtyArmIds.push(armId);
    }

    return {
      added,
      removed,
      changed,
      total: added + removed + changed,
      dirtyArmIds,
    };
  }, [saved, working]);

  /* ------------------------------ API diff ------------------------------ */

  const diff = useMemo<EntriesDiff>(() => {
    const armIds = new Set([...Object.keys(saved), ...Object.keys(working)]);
    const added: AddedEntry[] = [];
    const removed: RemovedEntry[] = [];

    for (const armId of armIds) {
      const d = diffArm(saved[armId] ?? EMPTY, working[armId] ?? EMPTY, armId);
      added.push(...d.added);
      removed.push(...d.removed);
    }

    return { added, removed };
  }, [saved, working]);

  return {
    entries,
    allEntries: working,
    changes,
    diff,
    isDirty: changes.total > 0,
    setEntry,
    removeEntryById,
    hydrate,
    commit,
    discard,
    restore,
  };
};
