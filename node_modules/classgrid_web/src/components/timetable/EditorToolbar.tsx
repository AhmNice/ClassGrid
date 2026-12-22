import SelectField, { type SelectOption } from "./SelectField";
import ViewToggle, { type EditorView } from "./ViewToggle";

interface EditorToolbarProps {
  view: EditorView;
  onViewChange: (view: EditorView) => void;

  // class view
  classArmOptions: SelectOption[];
  classArmId: string;
  onClassArmChange: (id: string) => void;

  // master grid
  stageOptions: SelectOption[];
  classStageId: string;
  onStageChange: (id: string) => void;
  levelOptions: SelectOption[];
  classLevelId: string;
  onLevelChange: (id: string) => void;
}

const EditorToolbar = ({
  view,
  onViewChange,
  classArmOptions,
  classArmId,
  onClassArmChange,
  stageOptions,
  classStageId,
  onStageChange,
  levelOptions,
  classLevelId,
  onLevelChange,
}: EditorToolbarProps) => (
  <div className="flex flex-wrap items-center gap-space-md rounded-md bg-surface-container p-space-sm">
    {view === "class" ? (
      <SelectField
        label="Class arm"
        options={classArmOptions}
        value={classArmId}
        onChange={onClassArmChange}
        placeholder="Select a class arm…"
      />
    ) : (
      <>
        <SelectField
          label="Class stage"
          options={stageOptions}
          value={classStageId}
          onChange={onStageChange}
          placeholder="All stages"
        />
        <SelectField
          label="Class level"
          options={levelOptions}
          value={classLevelId}
          onChange={onLevelChange}
          placeholder="All levels"
          disabled={levelOptions.length === 0}
        />
      </>
    )}

    <div className="ml-auto">
      <ViewToggle value={view} onChange={onViewChange} />
    </div>
  </div>
);

export default EditorToolbar;
