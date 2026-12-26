import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import Pagination from "../../components/Pagination";
import { FilePlus, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import AddTeacherModal, {
  type TeacherUpdateData,
} from "../../components/modal/AddTeacherModal";
import type {
  ITeacher,
  ITeacherCreate,
} from "../../interface/teacher.interface";
import { useTeacherStore } from "../../store/teacher.store";
import type { RequestResponse } from "../../interface/common.interface";
import TeacherFilter from "../../components/teacher/TeacherFilter";
import {
  DEFAULT_TEACHER_FILTERS,
  type TeacherFilterState,
} from "../../components/teacher/TeacherTypes";
import TeacherTable from "../../components/teacher/TeacherTable";
import ImportTeachersModal, {
  type TeacherImportResult,
} from "../../components/modal/ImportTeacherModal";
import TeacherInspector from "../../components/teacher/TeacherInspector";

const Teachers = () => {
  const [openModal, setOpenModal] = useState(false);
  const [openImportModal, setOpenImportModal] = useState(false);
  const [filters, setFilters] = useState<TeacherFilterState>(
    DEFAULT_TEACHER_FILTERS,
  );
  const [selected, setSelected] = useState<ITeacher | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const createTeacher = useTeacherStore((state) => state.createTeacher);
  const importTeachers = useTeacherStore((state) => state.importTeachers);
  const teachers = useTeacherStore((state) => state.teachers);
  const fetchTeachers = useTeacherStore((state) => state.getTeachers);

  const handleImport = async (
    items: ITeacherCreate[],
  ): Promise<TeacherImportResult> => {
    const result = await importTeachers(items);
    if (!result.success) throw new Error(result.message);
    return { created: result.data?.imported ?? items.length, failed: [] };
  };

  // Load once on mount. `fetchTeachers` is stable in your store, so no loop.
  useEffect(() => {
    fetchTeachers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredTeachers = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return teachers.filter((t) => {
      if (filters.status === "ACTIVE" && !t.isActive) return false;
      if (filters.status === "INACTIVE" && t.isActive) return false;
      if (filters.title !== "ALL" && t.title !== filters.title) return false;
      if (!q) return true;
      return [t.firstName, t.lastName, t.email, t.staffCode, t.phone]
        .filter((v): v is string => Boolean(v))
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [teachers, filters]);

  // Clamp so the page stays valid if the list gets shorter.
  const pageCount = Math.max(1, Math.ceil(filteredTeachers.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedTeachers = filteredTeachers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const handleFilterChange = (next: TeacherFilterState) => {
    setFilters(next);
    setPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleSubmit = async (
    data: ITeacherCreate | TeacherUpdateData,
  ): Promise<RequestResponse<ITeacher>> => {
    const result = await createTeacher(data as ITeacherCreate);
    return result;
  };

  return (
    <MainLayout>
      <section className="flex flex-col gap-3">
        <TitleCard
          title="Teachers & Faculty Management"
          description="Manage teaching staff profiles, subject specializations, maximum period workloads, unavailable time windows, and timetable clash rules."
          PrimaryIcon={UserPlus}
          actionLabel="Add New Teacher"
          onButtonClick={() => setOpenModal(true)}
          secondaryAction={{
            label: "Bulk Import",
            to: () => setOpenImportModal(true),
            icon: <FilePlus strokeWidth={2} size={16} />,
          }}
        />

        {openModal && (
          <AddTeacherModal
            close={() => setOpenModal(false)}
            onSubmit={handleSubmit}
          />
        )}
        {openImportModal && (
          <ImportTeachersModal
            onClose={() => setOpenImportModal(false)}
            onImport={handleImport}
          />
        )}

        <TeacherFilter
          teachers={teachers}
          filters={filters}
          onChange={handleFilterChange}
        />

        <div className="grid gap-3 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-2">
            <TeacherTable
              data={pagedTeachers}
              title="Teachers"
              selected={selected}
              onSelect={setSelected}
            />
            <Pagination
              label="Teachers"
              page={currentPage}
              pageSize={pageSize}
              total={filteredTeachers.length}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
          <TeacherInspector item={selected} />
        </div>
      </section>
    </MainLayout>
  );
};

export default Teachers;
