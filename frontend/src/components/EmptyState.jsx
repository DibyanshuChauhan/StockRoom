export default function EmptyState({ title, message }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">⌕</div>
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  );
}
