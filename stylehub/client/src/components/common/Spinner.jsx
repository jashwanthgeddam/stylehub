const Spinner = ({ fullScreen = false, label = 'Loading...' }) => {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-8 h-8 rounded-full border-2 border-beige-200 border-t-obsidian animate-spin" />
      <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">{label}</p>
    </div>
  );

  if (fullScreen) {
    return <div className="min-h-[60vh] flex items-center justify-center">{inner}</div>;
  }
  return inner;
};

export default Spinner;
