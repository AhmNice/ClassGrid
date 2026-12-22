import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ModalDialog from "../../components/modal/ModalDialog";
import MainLayout from "../../layout/MainLayout";
import api from "../../lib/axios";
import type { IAcademicTrack } from "../../interface/academicTrack.interface";
import { cx, FOCUS_RING, INPUT } from "../../utils/authUi";

interface TrackFormValues {
  name: string;
  description: string;
}

const EMPTY_FORM: TrackFormValues = { name: "", description: "" };

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response &&
    typeof error.response.data === "object" &&
    error.response.data !== null &&
    "message" in error.response.data &&
    typeof error.response.data.message === "string"
  ) {
    return error.response.data.message;
  }
  return fallback;
};

const AcademicTracks = () => {
  const [tracks, setTracks] = useState<IAcademicTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<IAcademicTrack | null>(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDeactivation, setPendingDeactivation] =
    useState<IAcademicTrack | null>(null);
  const [updatingTrackId, setUpdatingTrackId] = useState<string | null>(null);

  const fetchTracks = useCallback(async () => {
    const { data } = await api.get<{ data: IAcademicTrack[] }>(
      "/academic-tracks",
    );
    return Array.isArray(data.data) ? data.data : [];
  }, []);

  const loadTracks = useCallback(async () => {
    try {
      setTracks(await fetchTracks());
    } catch (error) {
      setLoadError(
        getErrorMessage(
          error,
          "Could not load academic tracks. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [fetchTracks]);

  useEffect(() => {
    let cancelled = false;
    void fetchTracks()
      .then((loadedTracks) => {
        if (!cancelled) setTracks(loadedTracks);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            getErrorMessage(
              error,
              "Could not load academic tracks. Please try again.",
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchTracks]);

  const startCreate = () => {
    setEditingTrack(null);
    setFormValues(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const startEdit = (track: IAcademicTrack) => {
    setEditingTrack(track);
    setFormValues({
      name: track.name,
      description: track.description ?? "",
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = formValues.name.trim();
    if (!name) {
      setFormError("Track name is required.");
      return;
    }

    setSaving(true);
    setFormError(null);
    const payload = {
      name,
      description: formValues.description.trim() || null,
    };
    try {
      if (editingTrack) {
        await api.patch(`/academic-tracks/${editingTrack.id}`, payload);
        toast.success("Academic track updated");
      } else {
        await api.post("/academic-tracks", payload);
        toast.success("Academic track created");
      }
      setFormOpen(false);
      setLoading(true);
      setLoadError(null);
      await loadTracks();
    } catch (error) {
      setFormError(
        getErrorMessage(
          error,
          editingTrack
            ? "Could not update this academic track. Please try again."
            : "Could not create this academic track. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const setTrackActive = async (track: IAcademicTrack, isActive: boolean) => {
    setUpdatingTrackId(track.id);
    try {
      const { data } = await api.patch<{ data: IAcademicTrack }>(
        `/academic-tracks/${track.id}`,
        { isActive },
      );
      setTracks((current) =>
        current.map((item) => (item.id === track.id ? data.data : item)),
      );
      toast.success(
        isActive ? "Academic track activated" : "Academic track deactivated",
      );
      setPendingDeactivation(null);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not update the academic track status."),
      );
    } finally {
      setUpdatingTrackId(null);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-5xl space-y-space-xl">
        <header className="flex flex-col gap-space-md sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-space-xs">
            <h1 className="font-heading text-2xl font-bold text-on-surface">
              Academic tracks
            </h1>
            <p className="text-sm text-on-surface-variant">
              Manage the tracks used to organize senior secondary classes and
              subjects.
            </p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className={cx(
              "w-fit rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover",
              FOCUS_RING,
            )}
          >
            Add academic track
          </button>
        </header>

        {formOpen && (
          <ModalDialog
            title={
              editingTrack ? "Edit academic track" : "Create academic track"
            }
            onClose={() => setFormOpen(false)}
            isBusy={saving}
          >
            <form onSubmit={submitForm} className="space-y-space-lg p-space-lg">
              <p className="text-sm text-on-surface-variant">
                Track links to existing classes and subjects are preserved when
                a track is renamed.
              </p>
              {formError && (
                <p
                  role="alert"
                  className="rounded-sm bg-error-container p-space-md text-sm text-on-error-container"
                >
                  {formError}
                </p>
              )}
              <div className="space-y-space-xs">
                <label
                  htmlFor="academic-track-name"
                  className="text-sm font-medium text-on-surface"
                >
                  Track name <span aria-hidden="true">*</span>
                </label>
                <input
                  id="academic-track-name"
                  required
                  maxLength={100}
                  autoComplete="off"
                  value={formValues.name}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  className={cx(INPUT, "border-(--input-border)", FOCUS_RING)}
                />
              </div>
              <div className="space-y-space-xs">
                <label
                  htmlFor="academic-track-description"
                  className="text-sm font-medium text-on-surface"
                >
                  Description{" "}
                  <span className="font-normal text-on-surface-variant">
                    (optional)
                  </span>
                </label>
                <textarea
                  id="academic-track-description"
                  rows={3}
                  maxLength={500}
                  value={formValues.description}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className={cx(
                    INPUT,
                    "min-h-24 border-(--input-border)",
                    FOCUS_RING,
                  )}
                />
              </div>
              <div className="flex flex-wrap justify-end gap-space-sm border-t border-outline-variant/30 pt-space-lg">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                  className={cx(
                    "rounded-sm px-space-lg py-space-sm text-sm font-medium text-on-surface transition-colors hover:bg-surface-container disabled:opacity-60",
                    FOCUS_RING,
                  )}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={cx(
                    "rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60",
                    FOCUS_RING,
                  )}
                >
                  {saving
                    ? "Saving…"
                    : editingTrack
                      ? "Save changes"
                      : "Create track"}
                </button>
              </div>
            </form>
          </ModalDialog>
        )}

        <section
          aria-labelledby="academic-track-list-heading"
          className="space-y-space-md rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          <div className="flex items-center justify-between gap-space-md">
            <h2
              id="academic-track-list-heading"
              className="font-heading text-lg font-semibold text-on-surface"
            >
              School tracks
            </h2>
            {!loading && (
              <span className="text-sm text-on-surface-variant">
                {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
              </span>
            )}
          </div>

          {loading ? (
            <p
              role="status"
              className="py-space-lg text-sm text-on-surface-variant"
            >
              Loading academic tracks…
            </p>
          ) : loadError ? (
            <div className="space-y-space-md" role="alert">
              <p className="rounded-sm bg-error-container p-space-md text-sm text-on-error-container">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setLoadError(null);
                  void loadTracks();
                }}
                className={cx(
                  "rounded-sm border border-outline-variant px-space-md py-space-sm text-sm font-medium text-on-surface hover:bg-surface-container",
                  FOCUS_RING,
                )}
              >
                Retry
              </button>
            </div>
          ) : tracks.length === 0 ? (
            <div className="rounded-md border border-dashed border-outline-variant p-space-xl text-center">
              <p className="font-medium text-on-surface">
                No academic tracks found
              </p>
              <p className="mt-space-xs text-sm text-on-surface-variant">
                Default tracks are initialized for each school. You can also
                create a custom track.
              </p>
              <button
                type="button"
                onClick={startCreate}
                className={cx(
                  "mt-space-md rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary hover:bg-primary-hover",
                  FOCUS_RING,
                )}
              >
                Create a track
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/30">
              {tracks.map((track) => {
                const armCount = track.classArmIds?.length ?? 0;
                const subjectCount = track.subjectIds?.length ?? 0;
                return (
                  <li
                    key={track.id}
                    className="flex flex-col gap-space-md py-space-lg first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-space-xs">
                      <div className="flex flex-wrap items-center gap-space-sm">
                        <h3 className="font-semibold text-on-surface">
                          {track.name}
                        </h3>
                        <span className="rounded-full bg-surface-container px-space-sm py-0.5 text-xs text-on-surface-variant">
                          {track.isDefault ? "Default" : "Custom"}
                        </span>
                        <span
                          className={cx(
                            "rounded-full px-space-sm py-0.5 text-xs font-medium",
                            track.isActive
                              ? "bg-success-container text-on-success-container"
                              : "bg-surface-container text-on-surface-variant",
                          )}
                        >
                          {track.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="text-sm text-on-surface-variant">
                        {track.description || "No description"}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        Referenced by {armCount}{" "}
                        {armCount === 1 ? "class arm" : "class arms"} and{" "}
                        {subjectCount}{" "}
                        {subjectCount === 1 ? "subject" : "subjects"}.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-space-sm">
                      <button
                        type="button"
                        onClick={() => startEdit(track)}
                        className={cx(
                          "rounded-sm border border-outline-variant px-space-md py-space-sm text-sm font-medium text-on-surface hover:bg-surface-container",
                          FOCUS_RING,
                        )}
                      >
                        Edit
                      </button>
                      {track.isActive ? (
                        <button
                          type="button"
                          disabled={updatingTrackId === track.id}
                          onClick={() => setPendingDeactivation(track)}
                          className={cx(
                            "rounded-sm border border-error/50 px-space-md py-space-sm text-sm font-medium text-error hover:bg-error-container disabled:opacity-60",
                            FOCUS_RING,
                          )}
                        >
                          {updatingTrackId === track.id
                            ? "Updating…"
                            : "Deactivate"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingTrackId === track.id}
                          onClick={() => void setTrackActive(track, true)}
                          className={cx(
                            "rounded-sm border border-outline-variant px-space-md py-space-sm text-sm font-medium text-on-surface hover:bg-surface-container disabled:opacity-60",
                            FOCUS_RING,
                          )}
                        >
                          {updatingTrackId === track.id
                            ? "Updating…"
                            : "Reactivate"}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {pendingDeactivation && (
        <ConfirmModal
          title="Deactivate academic track?"
          message={`${pendingDeactivation.name} will no longer be available for new class arms or subjects. Existing links will remain intact. This track is currently referenced by ${pendingDeactivation.classArmIds?.length ?? 0} class arms and ${pendingDeactivation.subjectIds?.length ?? 0} subjects.`}
          confirmLabel="Deactivate track"
          destructive
          isProcessing={updatingTrackId === pendingDeactivation.id}
          onConfirm={() => void setTrackActive(pendingDeactivation, false)}
          onClose={() => setPendingDeactivation(null)}
        />
      )}
    </MainLayout>
  );
};

export default AcademicTracks;
