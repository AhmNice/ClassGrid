import { useEffect, useState } from "react";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import { School, Verified } from "lucide-react";
import ClassFilter from "../../components/class/ClassFilter";
import {
  type ClassFilterState,
  DEFAULT_CLASS_FILTERS,
} from "../../components/class/classTypes";
import AddClass_armModal from "../../components/modal/AddClass_armModal";
import type {
  IClassArm,
  IClassArmCreate,
  IClassArmUpdate,
} from "../../interface/classArm.interface";
import { useClassStore } from "../../store/class.store";
import ClassArmTable from "../../components/class/ClassArmTable";
import ClassInspector from "../../components/class/ClassInspector";
import { filterClassArm } from "../../utils/class.filter";
import ConfirmModal from "../../components/modal/ConfirmModal";

const Classes = () => {
  const [filters, setFilters] = useState<ClassFilterState>(
    DEFAULT_CLASS_FILTERS,
  );
  const [modal, setModal] = useState<{ editingArm?: IClassArm } | null>(null);
  const classLevels = useClassStore((s) => s.classes);
  const getClassLevels = useClassStore((s) => s.getClassLevels);
  const getClassArms = useClassStore((s) => s.getClassArms);
  const classArms = useClassStore((s) => s.classArms);
  const createClassArm = useClassStore((s) => s.createClassArm);
  const updateClassArm = useClassStore((s) => s.updateClassArm);
  const deleteClassArm = useClassStore((s) => s.deleteClassArm);
  const getAcademicTracks = useClassStore((s) => s.getAcademicTracks);
  const academicTracks = useClassStore((s) => s.academicTracks);
  const tracksLoading = useClassStore((s) => s.tracksLoading);
  const tracksError = useClassStore((s) => s.tracksError);
  const handleModalOpen = () => {
    setModal({});
  };
  const visible = filterClassArm(classArms, filters)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const handleModalClose = () => {
    setModal(null);
  };

  // The arm form needs the class levels to choose from, so load them when the
  // page opens. (`classLevels` is an array, so the old `!classLevels` check
  // was never true and nothing was ever fetched.)
  useEffect(() => {
    Promise.all([getClassLevels(), getClassArms(), getAcademicTracks()]);
  }, [getClassLevels, getClassArms, getAcademicTracks]);

  const handleSubmit = async (values: IClassArmCreate | IClassArmUpdate) => {
    if (modal?.editingArm) {
      const res = await updateClassArm(
        modal.editingArm.id,
        values as IClassArmUpdate,
        modal.editingArm.classLevelId,
      );
      if (!res.success) throw new Error(res.message);
      setSelected(
        useClassStore
          .getState()
          .classArms.find((arm) => arm.id === modal.editingArm?.id) ?? null,
      );
      return;
    }

    if (!("classLevelId" in values)) {
      throw new Error("Class level is required");
    }
    const res = await createClassArm(values);
    if (!res.success) throw new Error(res.message);
  };
  const [selected, setSelected] = useState<IClassArm | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IClassArm | null>(null);
  const [deleting, setDeleting] = useState(false);
  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      const result = await deleteClassArm(
        pendingDelete.id,
        pendingDelete.classLevelId,
      );
      if (result.success) {
        if (selected?.id === pendingDelete.id) setSelected(null);
        setPendingDelete(null);
      }
    } finally {
      setDeleting(false);
    }
  };
  const handleSelect = (item: IClassArm) => {
    setSelected(item);
  };
  return (
    <MainLayout>
      <section className="flex flex-col gap-3">
        {modal && (
          <AddClass_armModal
            type="ARM"
            onClose={handleModalClose}
            onSubmit={handleSubmit}
            classLevels={classLevels}
            tracks={academicTracks}
            tracksLoading={tracksLoading}
            tracksError={tracksError}
            onRetryTracks={() => void getAcademicTracks()}
            editingArm={modal.editingArm}
          />
        )}
        <TitleCard
          secondaryAction={{
            label: "View Class Level",
            to: "/classes/level",
            icon: <School size={16} strokeWidth={2} />,
          }}
          title="Class and Arms Management"
          actionLabel="Add New Class Arm"
          onButtonClick={handleModalOpen}
          description="Manage class arms and assign senior secondary academic tracks."
        />
        <ClassFilter
          classes={classArms}
          filters={filters}
          onChange={setFilters}
        />
        {/* Table takes two thirds, the inspector one third. On small screens
            they stack. `min-w-0` lets the table scroll sideways inside its
            column instead of stretching the page. */}
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <ClassArmTable
              title="Class Cohort Directory"
              data={visible}
              onSelect={handleSelect}
              selected={selected}
            />
          </div>
          <ClassInspector
            item={selected}
            onEdit={(arm) => setModal({ editingArm: arm })}
            onDelete={setPendingDelete}
          />
        </div>
      </section>
      <section className="flex gap-3 mt-3">
        <div className="bg-surface flex gap-2 p-space-md">
          <div
            aria-hidden="true"
            className="max-h-max bg-secondary-container p-space-md rounded-md text-primary shrink-0"
          >
            <Verified size={18} strokeWidth={2} />
          </div>

          <div className="space-y-space-xs">
            <h3 className="font-heading text-primary font-bold leading-tight text-md">
              NERDC Curriculum Compliance
              <span className="ml-2  inline-flex items-center gap-1 rounded-sm bg-primary-container px-space-sm py-space-xs font-mono text-[11px] font-medium uppercase tracking-wide text-on-primary-container">
                <Verified size={12} strokeWidth={2.5} aria-hidden="true" />
                Verified
              </span>
            </h3>
            <p className="text-xs leading-relaxed text-on-surface-variant">
              All 28 class arms strictly adhere to the Nigerian Educational
              Research and Development Council (NERDC) secondary curriculum
              framework, ensuring 35 instructional periods of 40 minutes per
              week across both Junior and Senior divisions.
            </p>
          </div>
        </div>
      </section>
      {pendingDelete && (
        <ConfirmModal
          title="Delete class arm?"
          message={`Permanently delete "${pendingDelete.className} ${pendingDelete.name}"? This cannot be undone.`}
          confirmLabel={deleting ? "Deleting…" : "Delete class arm"}
          destructive
          isProcessing={deleting}
          onClose={() => !deleting && setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </MainLayout>
  );
};

export default Classes;
