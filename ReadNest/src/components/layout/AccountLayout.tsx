import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logoutUser } from '../../features/auth/authSlice';
import { MainLayout } from './MainLayout';

interface AccountLayoutProps {
  children: ReactNode;
}

const accountLinks = [
  { to: '/address', icon: 'fas fa-map-marker-alt', label: 'Address' },
  { to: '/orders', icon: 'fas fa-box', label: 'Orders' },
  { to: '/wallet', icon: 'fas fa-credit-card', label: 'Wallet' },
  { to: '/wishlist', icon: 'fas fa-heart', label: 'Wishlist' },
];

export function AccountLayout({ children }: AccountLayoutProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate('/');
  };

  return (
    <MainLayout>
      <div className="flex flex-col lg:flex-row min-h-[calc(100vh-70px)]">
        <aside className="w-full lg:w-80 bg-gray-200 border-b lg:border-b-0 lg:border-r border-gray-300 lg:sticky lg:top-[70px] lg:h-[calc(100vh-70px)] flex flex-col justify-between">
          <div>
            <NavLink to="/account">
              <div className="px-6 py-4 lg:py-6 border-b border-gray-300 hover:bg-gray-300/60 transition">
                <p className="text-gray-600 text-xs lg:text-sm mb-1">Hello,</p>
                <h2 className="text-lg lg:text-xl font-bold text-gray-900">
                  {user?.name ?? 'Reader'}
                </h2>
              </div>
            </NavLink>

            <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1">
              {accountLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `account-sidebar-item flex items-center justify-between px-4 lg:px-6 py-4 lg:py-5 border-b border-r lg:border-r-0 border-gray-300 ${
                      isActive ? 'active' : ''
                    }`
                  }
                >
                  <div className="flex items-center space-x-3 lg:space-x-4">
                    <i className={`${item.icon} text-lg lg:text-xl text-gray-800`} />
                    <span className="text-sm lg:text-base font-semibold text-gray-900">
                      {item.label}
                    </span>
                  </div>
                  <i className="hidden lg:block fas fa-chevron-right text-gray-800" />
                </NavLink>
              ))}

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="account-sidebar-item lg:hidden flex items-center px-4 py-4 border-b border-gray-300 cursor-pointer text-left"
              >
                <i className="fas fa-sign-out-alt text-gray-800 text-lg mr-3" />
                <span className="text-sm font-semibold text-gray-900">Log Out</span>
              </button>
            </nav>
          </div>

          <div className="hidden lg:block bg-gray-200 border-t border-gray-300">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full flex items-center px-6 py-5 hover:bg-gray-300 transition-colors cursor-pointer"
            >
              <i className="fas fa-sign-out-alt text-gray-800 text-xl mr-3" />
              <span className="text-base font-semibold text-gray-900">Log Out</span>
            </button>
          </div>
        </aside>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </MainLayout>
  );
}
