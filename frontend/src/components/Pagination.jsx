export default function Pagination({ page, limit, total, onPageChange }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const first = total === 0 ? 0 : (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);
  return (
    <div className="pagination">
      <span>
        Showing{" "}
        <strong>
          {first}–{last}
        </strong>{" "}
        of <strong>{total}</strong>
      </span>
      <div className="pagination-controls">
        <button
          className="button button-quiet button-small"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <span className="page-count">
          Page {page} of {pages}
        </span>
        <button
          className="button button-quiet button-small"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
