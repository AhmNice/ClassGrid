import { useEffect, useState } from "react";
import type { CurrentAcademicSession } from "../../../interface/AcademicSession.interface";
import api from "../../../lib/axios";
import { useAcademicSessionStore } from "../../../store/academic-session.store";
import { useAuthStore } from "../../../store/auth.store";

interface SchoolState {
  schoolId: string;
  name: string;
}

interface SessionState {
  userId: string;
  sessionName: string | null;
  termName: string | null;
}

/** Loads the school name and current session/term shown in the sidebar. */
export const useSidebarWorkspace = () => {
  const user = useAuthStore((state) => state.user);
  const getCurrentSession = useAcademicSessionStore(
    (state) => state.getCurrentSession,
  );

  const [schoolState, setSchoolState] = useState<SchoolState>({
    schoolId: "",
    name: "",
  });
  const [sessionState, setSessionState] = useState<SessionState>({
    userId: "",
    sessionName: null,
    termName: null,
  });

  const schoolId = user?.schoolId ?? "";

  useEffect(() => {
    if (!schoolId) return;
    let active = true;

    api
      .get<{ data?: { name?: string } }>(`/schools/${schoolId}`)
      .then(({ data }) => {
        if (!active) return;
        if (!data.data?.name) {
          setSchoolState({ schoolId, name: "School unavailable" });
          return;
        }
        setSchoolState({ schoolId, name: data.data.name });
      })
      .catch(() => {
        if (!active) return;
        setSchoolState({ schoolId, name: "School unavailable" });
      });

    return () => {
      active = false;
    };
  }, [schoolId]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    getCurrentSession().then((result) => {
      if (!active) return;
      if (!result.success || !result.data) {
        setSessionState({
          userId: user.id,
          sessionName: result.message.toLowerCase().includes("no current session")
            ? null
            : "Session unavailable",
          termName: null,
        });
        return;
      }

      const session: CurrentAcademicSession = result.data;
      setSessionState({
        userId: user.id,
        sessionName: session.sessionName,
        termName: session.termLabel
          ? `${session.termLabel.charAt(0)}${session.termLabel.slice(1).toLowerCase()} Term`
          : null,
      });
    });

    return () => {
      active = false;
    };
  }, [getCurrentSession, user?.id]);

  const schoolLoaded = schoolState.schoolId === schoolId && Boolean(schoolState.name);
  const schoolUnavailable =
    !schoolId || (schoolLoaded && schoolState.name === "School unavailable");
  const schoolReady = schoolLoaded && !schoolUnavailable;
  const schoolName = schoolLoaded
    ? schoolState.name
    : schoolId
      ? "Loading school…"
      : "School unavailable";

  const sessionIsCurrent = sessionState.userId === user?.id;
  const sessionLabel = !user
    ? "No active session"
    : sessionIsCurrent
      ? (sessionState.sessionName ?? "No active session")
      : "Loading session…";
  const termLabel = sessionIsCurrent ? (sessionState.termName ?? "") : "";

  return { schoolName, schoolReady, schoolUnavailable, sessionLabel, termLabel };
};
