interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="flex justify-center lg:justify-end items-center p-4 sm:p-6 border-t border-gray-200">
      <nav aria-label="Page navigation">
        <ul className="flex items-center gap-2 text-sm">
          {currentPage > 1 && (
            <li>
              <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                className="px-3 py-2 rounded-lg border bg-white hover:bg-gray-100 transition cursor-pointer"
              >
                Prev
              </button>
            </li>
          )}

          <li className="block sm:hidden">
            <span className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">
              {currentPage} / {totalPages}
            </span>
          </li>

          {pages.map((page) => (
            <li key={page} className="hidden sm:block">
              <button
                type="button"
                onClick={() => onPageChange(page)}
                className={`px-4 py-2 rounded-lg border font-medium transition cursor-pointer ${
                  page === currentPage
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {page}
              </button>
            </li>
          ))}

          {currentPage < totalPages && (
            <li>
              <button
                type="button"
                onClick={() => onPageChange(currentPage + 1)}
                className="px-3 py-2 rounded-lg border bg-white hover:bg-gray-100 transition cursor-pointer"
              >
                Next
              </button>
            </li>
          )}
        </ul>
      </nav>
    </div>
  );
}
