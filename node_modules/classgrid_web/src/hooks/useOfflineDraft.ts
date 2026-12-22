import { useCallback, useState } from "react";
import type { EntriesByArm } from "../components/timetable/useEntriesEditor";

interface OfflineDraft {
  savedAt: number;
  arms: EntriesByArm;
}

const keyFor = (timetableId?: string) =>
  `timetable-offline-draft:${timetableId ?? ""}`;

const read = (timetableId?: string): OfflineDraft | null => {
  if (!timetableId) return null;
  try {
    const raw = localStorage.getItem(keyFor(timetableId));
    return raw ? (JSON.parse(raw) as OfflineDraft) : null;
  } catch {
    return null; // storage blocked or corrupted JSON
  }
};

export const useOfflineDraft = (timetableId?: string) => {
  const [draft, setDraft] = useState<OfflineDraft | null>(() =>
    read(timetableId),
  );

  /** Returns false if the browser refused (quota exceeded, private mode). */
  const save = useCallback(
    (arms: EntriesByArm): boolean => {
      if (!timetableId) return false;
      const next: OfflineDraft = { savedAt: Date.now(), arms };
      try {
        localStorage.setItem(keyFor(timetableId), JSON.stringify(next));
        setDraft(next);
        return true;
      } catch {
        return false;
      }
    },
    [timetableId],
  );

  /** Call after a successful server save or a discard. */
  const clear = useCallback(() => {
    if (timetableId) {
      try {
        localStorage.removeItem(keyFor(timetableId));
      } catch {
        /* ignore */
      }
    }
    setDraft(null);
  }, [timetableId]);

  return { draft, savedAt: draft?.savedAt ?? null, save, clear };
};
