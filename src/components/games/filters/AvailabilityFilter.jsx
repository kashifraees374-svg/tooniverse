export default function AvailabilityFilter({ availability, setAvailability }) {
  return (
    <div className="chips" aria-label="Availability">
      {[
        ["All", "All games"],
        ["available", "Play now"],
        ["coming-soon", "Coming soon"],
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={availability === value}
          className={availability === value ? "chosen" : ""}
          onClick={() => setAvailability(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
