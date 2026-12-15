import { useEffect, useState } from 'react';


export function usePaging(items, perPage = 10, resetKey = '') {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / perPage));

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const start = (page - 1) * perPage;
  return {
    shown: items.slice(start, start + perPage),
    page,
    pages,
    setPage,
    total: items.length,
    start,
    perPage,
  };
}

export default function Pager({ paging }) {
  const { page, pages, setPage, total, start, perPage } = paging;
  if (total <= perPage) return null;

  return (
    <div className="pager">
      <span>
        Showing {start + 1}-{Math.min(start + perPage, total)} of {total}
      </span>
      <div className="pager-buttons">
        <button
          type="button"
          className="btn-sm btn-outline"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </button>
        <span>Page {page} of {pages}</span>
        <button
          type="button"
          className="btn-sm btn-outline"
          disabled={page === pages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}