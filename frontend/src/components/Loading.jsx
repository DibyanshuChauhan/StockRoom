export default function Loading({ label = "Loading data…" }) {
  return (
    <div className="state-card" role="status">
      <span className="spinner" />
      {label}
    </div>
  );
}
