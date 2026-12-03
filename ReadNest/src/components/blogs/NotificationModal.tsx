import type { BlogNotification } from '../../types/blog.types';
import { formatDate } from '../../utils/formatters';

interface NotificationModalProps {
  isOpen: boolean;
  notifications: BlogNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export function NotificationModal({
  isOpen,
  notifications,
  onClose,
  onMarkAllRead,
}: NotificationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-gray-900">Notifications</h3>
          <div className="flex items-center gap-3">
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <i className="fas fa-times" />
            </button>
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              No notifications yet.
            </div>
          ) : (
            notifications.map((note) => (
              <div
                key={note._id}
                className={`p-4 text-sm ${note.isRead ? 'bg-white' : 'bg-indigo-50/50'}`}
              >
                <p className="text-gray-800 font-medium">
                  {note.message ||
                    `${note.sender?.name || 'Someone'} interacted with your story`}
                </p>
                <p className="text-xs text-gray-400 mt-1">{formatDate(note.createdAt)}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
