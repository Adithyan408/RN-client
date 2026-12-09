import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { blogService } from '../../services/blog.service';
import type { BlogNotification } from '../../types/blog.types';
import { BRAND_LOGO_IMAGE } from '../../utils/formatters';
import { NotificationModal } from '../blogs/NotificationModal';

interface BlogLayoutProps {
  children: ReactNode;
  pageTitle?: string;
  showSearch?: boolean;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  onClearSearch?: () => void;
  showBackButton?: boolean;
  hideSidebar?: boolean;
}

const blogLinks = [
  { to: '/blog', icon: 'fa-solid fa-house', label: 'Home', end: true },
  { to: '/blog/library', icon: 'fa-solid fa-book', label: 'Library', end: false },
  { to: '/blog/stories', icon: 'fa-solid fa-pen-nib', label: 'Stories', end: false },
  { to: '/insights', icon: 'fa-solid fa-chart-line', label: 'Insights', end: false },
];

export function BlogLayout({
  children,
  pageTitle = 'Blogs',
  showSearch = false,
  searchQuery = '',
  onSearchChange,
  onClearSearch,
  showBackButton = false,
  hideSidebar = false,
}: BlogLayoutProps) {
  const navigate = useNavigate();
  const headerRef = useRef<HTMLElement | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<BlogNotification[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const syncHeight = () => {
      document.documentElement.style.setProperty('--blog-header-height', `${el.offsetHeight}px`);
    };

    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    observer.observe(el);
    window.addEventListener('resize', syncHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncHeight);
    };
  }, []);

  useEffect(() => {
    let active = true;
    blogService
      .getUnreadCount()
      .then((res) => {
        if (active) setUnreadCount(res.count ?? 0);
      })
      .catch(() => {
        // Ignore if unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenNotifications = async () => {
    setModalOpen(true);
    try {
      const list = await blogService.getNotifications();
      setNotifications(list);
    } catch {
      setNotifications([]);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await blogService.markAllNotificationsRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignore transient errors
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 overflow-x-clip">
      {/* Main Brand Header */}
      <header ref={headerRef} className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link to="/" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden shrink-0">
              <img
                src={BRAND_LOGO_IMAGE}
                alt="ReadNest Logo"
                className="w-full h-full object-cover"
              />
            </Link>
            <Link to="/" className="text-lg sm:text-xl font-bold text-gray-900 whitespace-nowrap">
              ReadNest
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Link
              to="/"
              className="text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-gray-100 transition whitespace-nowrap"
            >
              <span className="sm:hidden">Store</span>
              <span className="hidden sm:inline">Back to Store</span>
            </Link>
            <Link
              to="/account"
              className="text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-gray-100 transition whitespace-nowrap"
            >
              <i className="fas fa-user-circle mr-1 sm:mr-1.5" />
              Account
            </Link>
          </div>
        </div>

        {/* Sticky Subheader */}
        <div className="border-t border-gray-100 bg-white/95 backdrop-blur px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3 order-2 sm:order-3">
              {showBackButton && (
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium cursor-pointer"
                >
                  <i className="fas fa-arrow-left mr-1.5" />
                  Back
                </button>
              )}
              <h1 className="text-lg font-bold text-gray-900">{pageTitle}</h1>
            </div>

            {showSearch && onSearchChange && (
              <div className="relative order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search stories..."
                  className="w-full pl-9 pr-9 py-2 rounded-full border border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                />
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                {searchQuery && onClearSearch && (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    <i className="fas fa-times text-xs" />
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 sm:gap-3 order-2 sm:order-3">
              <Link
                to="/blog/addBlog"
                className="px-4 py-2 rounded-full bg-gray-900 text-white text-xs sm:text-sm font-semibold hover:bg-gray-800 transition flex items-center gap-2"
              >
                <i className="fas fa-pen-to-square" />
                <span>Publish</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleOpenNotifications()}
                className="relative p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
                aria-label="Notifications"
              >
                <i className="fas fa-bell" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {!hideSidebar && (
        <aside className="sticky top-[var(--blog-header-height,116px)] w-full bg-white/95 backdrop-blur border-b border-gray-200 px-3 sm:px-4 py-2.5 sm:py-3 z-30 lg:fixed lg:top-[var(--blog-header-height,116px)] lg:left-0 lg:w-60 lg:h-[calc(100vh-var(--blog-header-height,116px))] lg:border-r lg:border-b-0 lg:px-6 lg:py-8">
          <h3 className="hidden lg:block text-xs font-semibold text-gray-400 uppercase mb-6 tracking-wider">
            Explore
          </h3>

          <nav className="flex flex-row lg:flex-col gap-2 lg:gap-0 lg:space-y-1 overflow-x-auto lg:overflow-x-hidden no-scrollbar">
            {blogLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `blog-sidebar-link ${isActive ? 'active' : ''}`
                }
              >
                <i className={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:block my-8 border-t border-gray-100" />
          <p className="hidden lg:block text-xs text-gray-400 leading-relaxed">
            ReadNest Stories — thoughts, ideas &amp; experiences from readers like you.
          </p>
        </aside>
      )}

      <main className={`p-3 sm:p-6 min-w-0 ${hideSidebar ? 'max-w-4xl mx-auto' : 'lg:ml-60'}`}>
        {children}
      </main>

      <NotificationModal
        isOpen={modalOpen}
        notifications={notifications}
        onClose={() => setModalOpen(false)}
        onMarkAllRead={() => void handleMarkAllRead()}
      />
    </div>
  );
}
