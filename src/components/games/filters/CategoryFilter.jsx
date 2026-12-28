export default function CategoryFilter({ activeCategory, setActiveCategory }) {
  return (
    <div className="segmented" aria-label="Platform">
      {[
        ["All", "All platforms"],
        ["PC", "PC Games"],
        ["Mobile", "Mobile Games"],
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={activeCategory === value}
          className={activeCategory === value ? "selected" : ""}
          onClick={() => setActiveCategory(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
