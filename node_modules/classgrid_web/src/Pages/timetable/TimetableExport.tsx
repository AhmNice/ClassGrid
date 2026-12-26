import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import MainLayout from "../../layout/MainLayout.tsx";
import MasterExportCard, {
  type MasterExportOptions,
} from "../../components/timetable/export/MasterExportCard.tsx";
import PlannedExports from "../../components/timetable/export/PlannedExports.tsx";
import api from "../../lib/axios.ts";
import { useClassStore } from "../../store/class.store.ts";
import { useTeacherStore } from "../../store/teacher.store.ts";
import { useTimetableStore } from "../../store/timetable.store.ts";

const TimetableExport = () => {
  const { id = "" } = useParams<{ id: string }>();
  const timetable = useTimetableStore((s) => s.currentTimetable);
  const loading = useTimetableStore((s) => s.loading);
  const error = useTimetableStore((s) => s.error);
  const getTimetable = useTimetableStore((s) => s.getTimeTablebyId);
  const arms = useClassStore((s) => s.classArms);
  const getClassArms = useClassStore((s) => s.getClassArms);
  const teachers = useTeacherStore((s) => s.teachers);
  const getTeachers = useTeacherStore((s) => s.getTeachers);
  useEffect(() => {
    if (id) void getTimetable(id);
  }, [id, getTimetable]);

  useEffect(() => {
    if (!arms.length) void getClassArms();
  }, [arms.length, getClassArms]);

  useEffect(() => {
    if (!teachers.length) void getTeachers();
  }, [teachers.length, getTeachers]);

  const exportMasterGrid = async ({ includeTeachers }: MasterExportOptions) => {
    try {
      const response = await api.get<Blob>(
        `/timetables/${id}/export/mastergrid`,
        {
          params: { showTeacherName: includeTeachers },
          responseType: "blob",
        },
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      const name = timetable?.name ?? "mastergrid";
      link.href = url;
      link.download = `${name.replace(/[\\/:*?"<>|]+/g, "-").trim()}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not export the master timetable. Please try again.");
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-space-xl">
        <header>
          <Link
            to={`/timetables/${id}`}
            className="inline-flex items-center gap-space-xs rounded-control text-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to timetable
          </Link>
          <h1 className="mt-space-lg text-2xl font-semibold tracking-tight text-on-surface">
            Export timetable
          </h1>
          <p className="text-sm text-on-surface-variant">
            {loading ? "Loading timetable…" : (timetable?.name ?? "Timetable")}
          </p>
        </header>

        {error && (
          <p
            role="alert"
            className="rounded-control bg-error-container p-space-md text-sm text-on-error-container"
          >
            {error}
          </p>
        )}

        <MasterExportCard
          stages={["JS", "SS"]}
          disabled={loading || !id}
          onExport={exportMasterGrid}
        />
        <PlannedExports
          timetableId={id}
          timetableName={timetable?.name}
          arms={arms}
          teachers={teachers}
        />
      </div>
    </MainLayout>
  );
};

export default TimetableExport;
