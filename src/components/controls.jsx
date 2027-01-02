export function Section({ label, meta, children }) {
  return (
    <section className="sidebar__section">
      <h2 className="sidebar__label">
        {label}
        {meta && <span className="sidebar__label-meta">{meta}</span>}
      </h2>
      {children}
    </section>
  );
}

export function Button({ primary, ...props }) {
  return (
    <button
      type="button"
      className={`sidebar__button${primary ? " sidebar__button--primary" : ""}`}
      {...props}
    />
  );
}

// options: [value, label] pairs
export function Choice({
  label,
  options,
  value,
  onChange,
  columns = options.length,
}) {
  return (
    <div
      className="sidebar__choice"
      role="group"
      aria-label={label}
      style={{
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
      }}
    >
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          className={`sidebar__choice-btn${
            option === value ? " sidebar__choice-btn--active" : ""
          }`}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, onChange, format, ...range }) {
  return (
    <label className="sidebar__field">
      <span className="sidebar__field-label">{label}</span>
      <input
        type="range"
        className="sidebar__slider"
        value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        {...range}
      />
      <span className="sidebar__value">{format(value)}</span>
    </label>
  );
}
