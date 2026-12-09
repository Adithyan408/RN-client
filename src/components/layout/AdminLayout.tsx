import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { setAdminSidebarOpen, toggleAdminSidebar } from '../../features/ui/uiSlice';
import { adminService } from '../../services/admin.service';
import type { BreadcrumbItem } from '../../types/user.types';
import { Breadcrumbs } from '../common/Breadcrumbs';

interface AdminLayoutProps {
  children: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

const adminNavItems = [
  { to: '/admin', icon: 'fas fa-th-large', label: 'Dashboard', end: true },
  { to: '/admin/products', icon: 'fas fa-box', label: 'Products', end: false },
  { to: '/admin/orders', icon: 'fas fa-shopping-bag', label: 'Orders', end: false },
  { to: '/admin/users', icon: 'fas fa-users', label: 'Customers', end: false },
  { to: '/admin/category', icon: 'fas fa-th', label: 'Category', end: false },
  { to: '/admin/coupon', icon: 'fas fa-ticket-alt', label: 'Voucher', end: false },
  { to: '/admin/blogs', icon: 'fas fa-blog', label: 'Blogs', end: false },
  { to: '/admin/banner', icon: 'fas fa-image', label: 'Banner', end: false },
];

export function AdminLayout({ children, breadcrumbs = [] }: AdminLayoutProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const sidebarOpen = useAppSelector((state) => state.ui.adminSidebarOpen);

  const handleLogout = async () => {
    try {
      await adminService.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      dispatch(setAdminAuthenticated(false));
      navigate('/admin/login');
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen flex flex-col">
      <header className="bg-white shadow-md sticky top-0 z-50 px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => dispatch(toggleAdminSidebar())}
            className="lg:hidden text-gray-600 focus:outline-none cursor-pointer"
            aria-label="Toggle sidebar"
          >
            <i className="fas fa-bars text-2xl" />
          </button>

          <NavLink to="/admin" className="flex items-center space-x-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-900 rounded-xl flex items-center justify-center shadow-lg">
              <i className="fas fa-chart-line text-white text-xl" />
            </div>
            <span className="text-xl sm:text-2xl font-black text-gray-800 tracking-tighter uppercase">
              ReadNest
            </span>
          </NavLink>
        </div>

        <div className="flex items-center space-x-3 sm:space-x-6">
          <div className="flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-full border border-indigo-100">
            <i className="fas fa-user-shield text-indigo-600" />
            <span className="text-xs font-black text-indigo-700 uppercase tracking-widest">
              Master Admin
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {sidebarOpen && (
          <div
            onClick={() => dispatch(setAdminSidebarOpen(false))}
            className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 top-[72px] lg:top-0 w-72 bg-white border-r border-gray-100 z-40 transform transition-transform duration-300 shadow-2xl lg:shadow-none lg:translate-x-0 lg:static lg:h-[calc(100vh-80px)] lg:sticky lg:top-[80px] flex flex-col ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <nav className="flex-1 overflow-y-auto py-6 no-scrollbar space-y-1">
            {adminNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => dispatch(setAdminSidebarOpen(false))}
                className={({ isActive }) =>
                  `sidebar-item flex items-center px-8 py-4 text-gray-500 font-bold text-sm hover:text-indigo-600 transition-all ${
                    isActive ? 'active text-indigo-600' : ''
                  }`
                }
              >
                <i className={`${item.icon} w-8 text-lg`} />
                <span>{item.label}</span>
              </NavLink>
            ))}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full flex items-center px-8 py-4 text-rose-500 font-bold text-sm mt-10 border-t border-gray-50 pt-8 hover:bg-rose-50 transition-colors cursor-pointer text-left"
            >
              <i className="fas fa-sign-out-alt w-8 text-lg" />
              <span>LOG OUT</span>
            </button>
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-8 lg:p-12 bg-gray-50 w-full overflow-x-hidden">
          <div className="max-w-[1400px] mx-auto">
            {breadcrumbs.length > 0 && (
              <div className="mb-6">
                <Breadcrumbs items={breadcrumbs} />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
