interface StatusBannerProps {
  type?: 'error' | 'success' | 'info';
  message: string | null | undefined;
  onDismiss?: () => void;
}

export function StatusBanner({
  type = 'error',
  message,
  onDismiss,
}: StatusBannerProps) {
  if (!message) return null;

  const styles =
    type === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
      : type === 'info'
        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
        : 'bg-red-50 border-red-200 text-red-700';

  const icon =
    type === 'success'
      ? 'fas fa-check-circle'
      : type === 'info'
        ? 'fas fa-info-circle'
        : 'fas fa-exclamation-circle';

  return (
    <div
      role="alert"
      className={`mb-4 p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${styles}`}
    >
      <div className="flex items-center gap-2.5">
        <i className={icon} />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs opacity-60 hover:opacity-100"
          aria-label="Dismiss message"
        >
          <i className="fas fa-times" />
        </button>
      )}
    </div>
  );
}
