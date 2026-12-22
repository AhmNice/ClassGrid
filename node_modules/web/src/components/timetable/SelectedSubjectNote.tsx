const SelectedSubjectNote = ({ name }: { name: string }) => (
  <p className="text-xs text-on-surface-variant">
    Selected: <span className="font-medium text-on-surface">{name}</span>
  </p>
);

export default SelectedSubjectNote;
