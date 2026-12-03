import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { productService } from '../../services/product.service';
import type { LiveSearchProduct } from '../../types/book.types';
import { BRAND_LOGO_IMAGE, FALLBACK_BOOK_IMAGE, resolveImageUrl } from '../../utils/formatters';

export function Navbar() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const cartCount = useAppSelector((state) => state.cart.cartCount);

  const [desktopQuery, setDesktopQuery] = useState('');
  const [desktopResults, setDesktopResults] = useState<LiveSearchProduct[] | null>(null);
  const [mobileQuery, setMobileQuery] = useState('');
  const [mobileResults, setMobileResults] = useState<LiveSearchProduct[] | null>(null);

  const desktopRef = useRef<HTMLDivElement | null>(null);
  const mobileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (desktopRef.current && !desktopRef.current.contains(target)) {
        setDesktopResults(null);
      }
      if (mobileRef.current && !mobileRef.current.contains(target)) {
        setMobileResults(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const performSearch = async (query: string, target: 'desktop' | 'mobile') => {
    const trimmed = query.trim();
    if (!trimmed) {
      if (target === 'desktop') setDesktopResults(null);
      else setMobileResults(null);
      return;
    }
    try {
      const results = await productService.liveSearch(trimmed);
      if (target === 'desktop') setDesktopResults(results);
      else setMobileResults(results);
    } catch {
      if (target === 'desktop') setDesktopResults([]);
      else setMobileResults([]);
    }
  };

  const renderDropdown = (
    results: LiveSearchProduct[] | null,
    clearFn: () => void,
  ) => {
    if (results === null) return null;
    return (
      <div className="absolute left-0 w-full bg-white border border-gray-200 rounded-lg mt-1 shadow-lg z-50 max-h-60 overflow-y-auto">
        {results.length === 0 ? (
          <div className="px-4 py-3 text-sm text-gray-500">
            {user ? 'No matching books found.' : 'Sign in to use live search.'}
          </div>
        ) : (
          results.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => {
                clearFn();
                navigate(`/product?id=${item._id}`);
              }}
              className="w-full text-left flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 cursor-pointer"
            >
              <img
                src={resolveImageUrl(item.productImage?.[0], FALLBACK_BOOK_IMAGE)}
                alt={item.productName}
                className="w-9 h-12 object-cover rounded shrink-0 bg-gray-100"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">{item.productName}</p>
                {item.author && (
                  <p className="text-xs text-gray-500 truncate">{item.author}</p>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    );
  };

  return (
    <header className="bg-gray-300 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-2 lg:gap-6">
          <div className="flex items-center space-x-2 shrink-0">
            <div className="w-10 h-10 lg:w-14 lg:h-14 rounded-full overflow-hidden">
              <Link to="/">
                <img
                  src={BRAND_LOGO_IMAGE}
                  alt="ReadNest Logo"
                  className="w-full h-full object-cover"
                />
              </Link>
            </div>
            <Link to="/" className="text-lg lg:text-xl font-bold text-gray-800">
              ReadNest
            </Link>
          </div>

          <div ref={desktopRef} className="hidden md:block flex-1 max-w-md mx-4 lg:mx-8">
            <div className="flex items-center gap-2 relative">
              <div className="relative w-full">
                <input
                  type="text"
                  value={desktopQuery}
                  onChange={(e) => setDesktopQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      void performSearch(desktopQuery, 'desktop');
                    }
                  }}
                  placeholder="Search books..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-orange-500"
                  autoComplete="off"
                />
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                {renderDropdown(desktopResults, () => {
                  setDesktopResults(null);
                  setDesktopQuery('');
                })}
              </div>

              <button
                type="button"
                onClick={() => void performSearch(desktopQuery, 'desktop')}
                className="px-4 py-2 bg-[rgb(64_101_239)] text-white rounded-lg font-semibold hover:bg-orange-600 transition cursor-pointer"
              >
                Search
              </button>

              <button
                type="button"
                onClick={() => {
                  setDesktopQuery('');
                  setDesktopResults(null);
                }}
                className="px-3 py-2 bg-gray-200 text-gray-600 rounded-lg hover:bg-red-500 hover:text-white transition cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-3 lg:space-x-6">
            <button
              type="button"
              onClick={() => navigate('/blog')}
              className="flex items-center p-2 lg:px-4 lg:py-2 bg-white rounded-lg border border-gray-300 hover:bg-gray-50 cursor-pointer"
            >
              <i className="fas fa-bars text-gray-700" />
              <span className="hidden lg:inline text-sm font-medium text-gray-700 ml-2">
                BLOG
              </span>
            </button>

            <Link to="/cart" className="relative flex items-center p-2">
              <i className="fas fa-shopping-cart text-xl lg:text-2xl text-gray-700" />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
              <span className="hidden lg:inline text-sm font-medium text-gray-700 ml-1">
                Cart
              </span>
            </Link>

            {user ? (
              <Link
                to="/account"
                className="flex items-center p-2 lg:px-3 lg:py-2 hover:bg-gray-200 rounded-lg transition"
              >
                <i className="fas fa-user-circle text-xl lg:text-2xl text-gray-700" />
                <span className="hidden lg:inline text-sm font-medium text-gray-700 ml-2">
                  {user.name}
                </span>
                <i className="hidden lg:inline fas fa-chevron-down text-gray-700 text-xs ml-1" />
              </Link>
            ) : (
              <Link to="/login" className="flex items-center p-2">
                <i className="fas fa-user-circle text-xl lg:text-2xl text-gray-700" />
                <span className="hidden lg:inline text-sm font-medium text-gray-700 ml-2">
                  Login
                </span>
              </Link>
            )}
          </div>
        </div>

        <div ref={mobileRef} className="mt-3 md:hidden relative">
          <div className="flex items-center gap-2">
            <div className="relative w-full">
              <input
                type="text"
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void performSearch(mobileQuery, 'mobile');
                  }
                }}
                placeholder="Search books, authors..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 bg-white focus:outline-none focus:border-orange-500 text-sm"
                autoComplete="off"
              />
              <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>

            <button
              type="button"
              onClick={() => void performSearch(mobileQuery, 'mobile')}
              className="px-4 py-2 bg-[rgb(64_101_239)] text-white rounded-lg text-sm font-semibold cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileQuery('');
                setMobileResults(null);
              }}
              className="px-3 py-2 bg-gray-200 text-gray-600 rounded-lg text-sm cursor-pointer"
            >
              ✕
            </button>
          </div>

          {renderDropdown(mobileResults, () => {
            setMobileResults(null);
            setMobileQuery('');
          })}
        </div>
      </div>
    </header>
  );
}
