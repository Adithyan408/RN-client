import type { ReactNode } from 'react';

interface EmptyStateProps {
  iconClass?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  iconClass = 'fas fa-box-open',
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="bg-white p-10 rounded-xl shadow-sm text-center">
      <i className={`${iconClass} text-5xl text-gray-400 mb-4`} />
      <h2 className="text-xl font-semibold text-gray-700">{title}</h2>
      {description && <p className="text-gray-500 mt-2 text-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
