import { useState } from "react";
import { GraduationCap, Users, type LucideIcon } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../../lib/axios.ts";
import type { IClassArm } from "../../../interface/classArm.interface.ts";
import type { ITeacher } from "../../../interface/teacher.interface.ts";

type ExportKey = "classArm" | "teacher";

type Props = {
  timetableId: string;
  timetableName?: string;
  arms: IClassArm[];
  teachers: ITeacher[];
  comingSoon?: Partial<Record<ExportKey, boolean>>;
};

type ExportRowProps = {
  id: string;
  label: string;
  placeholder: string;
  icon: LucideIcon;
  options: { value: string; label: string }[];
  comingSoon?: boolean;
  busy?: boolean;
  onExport: (value: string, label: string) => void | Promise<void>;
};

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const ExportRow = ({
  id,
  label,
  placeholder,
  icon: Icon,
  options,
  comingSoon = false,
  busy = false,
  onExport,
}: ExportRowProps) => {
  const [value, setValue] = useState("");
  const selected = options.find((option) => option.value === value);

  return (
    <li className="flex flex-wrap items-center gap-space-md px-space-lg py-space-md">
      <Icon
        size={17}
        aria-hidden="true"
        className="shrink-0 text-on-surface-variant"
      />
      <div className="min-w-32 flex-1">
        <label
          className="block text-sm font-medium text-on-surface"
          htmlFor={id}
        >
          {label}
        </label>
        {comingSoon && (
          <span id={`${id}-status`} className="text-xs text-on-surface-variant">
            Coming soon
          </span>
        )}
      </div>
      <select
        id={id}
        value={value}
        disabled={comingSoon || busy}
        aria-describedby={comingSoon ? `${id}-status` : undefined}
        onChange={(event) => setValue(event.target.value)}
        className={`rounded-control border border-outline-variant/50 bg-surface px-space-sm py-space-xs text-sm text-on-surface disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={comingSoon || busy || !selected}
        onClick={() => selected && void onExport(selected.value, selected.label)}
        className={`rounded-control bg-primary px-space-md py-space-sm text-sm font-medium text-on-primary disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
      >
        {busy ? "Exporting..." : "Export"}
      </button>
    </li>
  );
};

const PlannedExports = ({
  timetableId,
  timetableName,
  arms,
  teachers,
  comingSoon = {},
}: Props) => {
  const [exportingArm, setExportingArm] = useState(false);
  const [exportingTeacher, setExportingTeacher] = useState(false);
  const armOptions = arms
    .map((arm) => ({ value: arm.id, label: `${arm.className} ${arm.name}` }))
    .sort((a, b) =>
      a.label.localeCompare(b.label, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );

  const teacherOptions = teachers.map((teacher) => ({
    value: teacher.id,
    label: [teacher.title, teacher.firstName, teacher.lastName]
      .filter(Boolean)
      .join(" "),
  }));

  const exportTeacher = async (teacherId: string, teacherName: string) => {
    if (!timetableId) return;
    setExportingTeacher(true);
    try {
      const response = await api.get<Blob>(
        `/timetables/${timetableId}/export/teacher/${teacherId}`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      const safeName = (timetableName ?? "timetable").replace(
        /[\\/:*?"<>|]+/g,
        "-",
      ).trim();
      const safeTeacher = teacherName.replace(/[\\/:*?"<>|]+/g, "-").trim();
      link.href = url;
      link.download = `${safeName}-${safeTeacher}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not export the teacher timetable. Please try again.");
    } finally {
      setExportingTeacher(false);
    }
  };

  const exportClassArm = async (classArmId: string, classArmName: string) => {
    if (!timetableId) return;
    setExportingArm(true);
    try {
      const response = await api.get<Blob>(
        `/timetables/${timetableId}/export/class/${classArmId}`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      const safeTimetable = (timetableName ?? "timetable").replace(
        /[\\/:*?"<>|]+/g,
        "-",
      ).trim();
      const safeClass = classArmName.replace(/[\\/:*?"<>|]+/g, "-").trim();
      link.href = url;
      link.download = `${safeTimetable}-${safeClass}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not export the class timetable. Please try again.");
    } finally {
      setExportingArm(false);
    }
  };

  return (
    <section aria-labelledby="planned-title">
      <h2 id="planned-title" className="text-sm font-semibold text-on-surface">
        More exports
      </h2>
      <ul className="mt-space-sm divide-y divide-outline-variant/30 overflow-hidden rounded-xl border border-outline-variant/40 bg-surface">
        <ExportRow
          id="export-class-arm"
          label="Class arm"
          placeholder="Select a class arm"
          icon={GraduationCap}
          options={armOptions}
          busy={exportingArm}
          onExport={exportClassArm}
        />
        <ExportRow
          id="export-teacher"
          label="Teacher"
          placeholder="Select a teacher"
          icon={Users}
          options={teacherOptions}
          comingSoon={comingSoon.teacher}
          busy={exportingTeacher}
          onExport={exportTeacher}
        />
      </ul>
    </section>
  );
};

export default PlannedExports;
