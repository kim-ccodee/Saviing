interface ToolbarProps {
  onSaveClick: () => void;
}

const Toolbar = ({ onSaveClick }: ToolbarProps) => {
  return (
    <div className="flex justify-end p-2">
      <button
        onClick={onSaveClick}
        className="rounded bg-primary px-3 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary active:scale-95 active:brightness-90"
      >
        Save
      </button>
    </div>
  );
};

export default Toolbar;
