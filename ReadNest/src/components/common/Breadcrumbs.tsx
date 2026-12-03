import { Link } from 'react-router-dom';
import type { BreadcrumbItem } from '../../types/user.types';

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  const visibleItems = items.filter((item) => item.name.trim() !== '');
  if (visibleItems.length === 0) return null;

  return (
    <nav className="text-sm text-gray-500 mb-4" aria-label="Breadcrumb">
      <ol className="flex items-center flex-wrap space-x-2">
        {visibleItems.map((crumb, index) => {
          const isLast = index === visibleItems.length - 1;
          return (
            <li key={`${crumb.url}-${index}`} className="flex items-center">
              {!isLast ? (
                <>
                  <Link
                    to={crumb.url}
                    className="hover:text-indigo-600 font-medium transition-colors"
                  >
                    {crumb.name}
                  </Link>
                  <span className="mx-2 text-gray-400">›</span>
                </>
              ) : (
                <span className="text-gray-800 font-semibold">{crumb.name}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
