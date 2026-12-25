export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-error" role="alert">
      <span>{error.message || "Something went wrong."}</span>
      {onRetry && (
        <button className="button button-small button-quiet" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
