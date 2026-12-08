interface PaginationProps {
  page: number
  lastPage: number
  onChange: (page: number) => void
}

/** Page numbers to show: always the first and last, plus two around the current page. */
function visiblePages(page: number, lastPage: number): (number | 'gap')[] {
  const pages: (number | 'gap')[] = []

  for (let n = 1; n <= lastPage; n++) {
    if (n === 1 || n === lastPage || Math.abs(n - page) <= 2) {
      pages.push(n)
    } else if (pages[pages.length - 1] !== 'gap') {
      pages.push('gap')
    }
  }

  return pages
}

export function Pagination({ page, lastPage, onChange }: PaginationProps) {
  if (lastPage <= 1) return null

  return (
    <nav className="pagination" aria-label="Pages">
      <button
        type="button"
        className="pagination__button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        ‹
      </button>
      {visiblePages(page, lastPage).map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="pagination__gap">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className="pagination__button"
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        className="pagination__button"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        ›
      </button>
    </nav>
  )
}
