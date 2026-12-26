import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { PromotionalBanner } from '../../components/banners/PromotionalBanner';
import { BookCard } from '../../components/books/BookCard';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { MainLayout } from '../../components/layout/MainLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { isUnauthorizedError } from '../../services/api';
import { productService } from '../../services/product.service';
import { wishlistService } from '../../services/wishlist.service';
import type { HomeResponse } from '../../types/book.types';

const SORT_OPTIONS = [
  { value: 'priceAsc', label: 'Price Low-High' },
  { value: 'priceDesc', label: 'Price High-Low' },
  { value: 'nameAsc', label: 'Name A-Z' },
  { value: 'nameDesc', label: 'Name Z-A' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
] as const;

export function HomePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState<HomeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  const selectedCategory = searchParams.get('category') || '';
  const selectedSort = searchParams.get('sort') || '';
  const selectedLanguages = searchParams.getAll('languages');
  const minParam = searchParams.get('min') || '';
  const maxParam = searchParams.get('max') || '';
  const searchKey = searchParams.toString();

  const [minInput, setMinInput] = useState(minParam);
  const [maxInput, setMaxInput] = useState(maxParam);
  const [priceError, setPriceError] = useState('');
  const [mobilePriceOpen, setMobilePriceOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(searchKey);
    const langs = params.getAll('languages');

    productService
      .getHomeProducts({
        category: params.get('category') || undefined,
        languages: langs.length > 0 ? langs : undefined,
        min: params.get('min') || undefined,
        max: params.get('max') || undefined,
        sort: params.get('sort') || undefined,
        page: Number(params.get('page')) || 1,
      })
      .then((res) => {
        if (!active) return;
        setData(res);
        setWishlistIds(res.wishlistProducts ?? []);
        setLoading(false);
        dispatch(setUser(res.user ?? null));
        dispatch(setCartCount(res.cartCount ?? 0));
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          showToast('Failed to load catalog.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [searchKey, dispatch, showToast]);

  const updateParams = (mutator: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    mutator(next);
    setSearchParams(next);
  };

  const handleCategorySelect = (categoryName: string) => {
    updateParams((next) => {
      if (categoryName) next.set('category', categoryName);
      else next.delete('category');
    });
  };

  const handleSortChange = (sortValue: string) => {
    updateParams((next) => {
      if (sortValue) next.set('sort', sortValue);
      else next.delete('sort');
    });
  };

  const handleLanguageToggle = (lang: string, singleSelect = false) => {
    updateParams((next) => {
      next.delete('languages');
      if (singleSelect) {
        if (lang) next.append('languages', lang);
      } else {
        const exists = selectedLanguages.includes(lang);
        const updated = exists
          ? selectedLanguages.filter((item) => item !== lang)
          : [...selectedLanguages, lang];
        updated.forEach((item) => next.append('languages', item));
      }
    });
  };

  const handlePriceApply = (e: FormEvent) => {
    e.preventDefault();
    const minVal = minInput ? Number(minInput) : null;
    const maxVal = maxInput ? Number(maxInput) : null;

    if ((minVal !== null && minVal < 0) || (maxVal !== null && maxVal < 0)) {
      setPriceError('Price values cannot be negative.');
      return;
    }
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setPriceError('Minimum price cannot exceed maximum price.');
      return;
    }
    setPriceError('');
    updateParams((next) => {
      if (minInput) next.set('min', minInput);
      else next.delete('min');
      if (maxInput) next.set('max', maxInput);
      else next.delete('max');
    });
  };

  const handleWishlistToggle = async (productId: string) => {
    try {
      const res = await wishlistService.toggleWishlist(productId);
      if (res.success) {
        setWishlistIds((prev) =>
          res.inWishlist
            ? [...prev, productId]
            : prev.filter((id) => id !== productId),
        );
        showToast(
          res.inWishlist ? 'Added to wishlist' : 'Removed from wishlist',
          'success',
        );
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        showToast('Please login to manage your wishlist', 'info');
        navigate('/login');
      } else {
        showToast('Failed to update wishlist', 'error');
      }
    }
  };

  const handlePageChange = (page: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(page));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = Boolean(
    selectedCategory ||
    selectedSort ||
    selectedLanguages.length > 0 ||
    minParam ||
    maxParam,
  );

  const handleClearFilters = () => {
    setMinInput('');
    setMaxInput('');
    setPriceError('');
    setMobilePriceOpen(false);
    setSearchParams({});
  };

  const categories = data?.categories ?? [];
  const categoryMap = new Map(categories.map((cat) => [cat.categoryName, cat]));
  const languages = data?.languages ?? [];
  const products = data?.products ?? [];
  const showHomeBanner = Boolean(data?.isHome && data?.homeBanner);

  return (
    <MainLayout>
      {/* Mobile & Tablet Sticky Filter Toolbar (stays pinned directly below Navbar) */}
      <div className="lg:hidden sticky top-[var(--navbar-height,104px)] z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        {/* Category Chips */}
        <div className="px-3 py-2 overflow-x-auto no-scrollbar border-b border-gray-100">
          <div className="flex gap-2 whitespace-nowrap">
            <button
              type="button"
              onClick={() => handleCategorySelect('')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${!selectedCategory
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => handleCategorySelect(cat.categoryName)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${selectedCategory === cat.categoryName
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                {cat.categoryName}
              </button>
            ))}
          </div>
        </div>

          {/* Sort + Language + Price + Reset (horizontally scrollable filters row) */}
          <div className="px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <select
              value={selectedSort}
              onChange={(e) => handleSortChange(e.target.value)}
              aria-label="Sort books"
              className="shrink-0 min-w-[125px] border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white font-medium text-gray-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="">Sort By</option>
              <option value="priceAsc">Price: Low → High</option>
              <option value="priceDesc">Price: High → Low</option>
              <option value="nameAsc">Name: A → Z</option>
              <option value="nameDesc">Name: Z → A</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>

            <select
              value={selectedLanguages[0] ?? ''}
              onChange={(e) => handleLanguageToggle(e.target.value, true)}
              aria-label="Filter by language"
              className="shrink-0 min-w-[115px] border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white font-medium text-gray-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="">Language</option>
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setMobilePriceOpen((prev) => !prev)}
              className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer ${mobilePriceOpen || minParam || maxParam
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : 'border-gray-300 bg-white text-gray-700'
                }`}
            >
              <span>Price</span>
              {(minParam || maxParam) && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
              )}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="shrink-0 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                aria-label="Reset filters"
              >
                Reset
              </button>
            )}
          </div>

          {/* Collapsible Sticky Price Filter Bar */}
          {mobilePriceOpen && (
            <form
              onSubmit={(e) => {
                handlePriceApply(e);
                setMobilePriceOpen(false);
              }}
              className="px-3 pb-2.5 pt-1 border-t border-gray-100 bg-gray-50/90 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min ₹"
                  value={minInput}
                  onChange={(e) => setMinInput(e.target.value)}
                  className="flex-1 min-w-0 border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white"
                />
                <input
                  type="number"
                  placeholder="Max ₹"
                  value={maxInput}
                  onChange={(e) => setMaxInput(e.target.value)}
                  className="flex-1 min-w-0 border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm bg-white"
                />
                <button
                  type="submit"
                  className="shrink-0 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  Apply
                </button>
                {(minParam || maxParam || minInput || maxInput) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinInput('');
                      setMaxInput('');
                      setPriceError('');
                      updateParams((next) => {
                        next.delete('min');
                        next.delete('max');
                      });
                      setMobilePriceOpen(false);
                    }}
                    className="shrink-0 px-2.5 py-1.5 bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {priceError && <p className="text-xs text-red-600">{priceError}</p>}
            </form>
          )}
        </div>

        {/* Desktop Sort Bar */}
        <div className="hidden lg:block bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center gap-6 text-sm overflow-x-auto no-scrollbar">
              <span className="font-semibold text-gray-700">Sort By:</span>
              {SORT_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <input
                    type="radio"
                    name="sort"
                    value={opt.value}
                    checked={selectedSort === opt.value}
                    onChange={() => handleSortChange(opt.value)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Main Layout */}
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Desktop Filter Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0 lg:sticky lg:top-[calc(var(--navbar-height,80px)+1rem)] lg:self-start">
              <div className="bg-white p-6 rounded-lg shadow-sm space-y-8 lg:max-h-[calc(100vh-var(--navbar-height,80px)-2rem)] lg:overflow-y-auto no-scrollbar">
                <div>
                  <h3 className="font-semibold mb-3">Categories</h3>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <button
                        type="button"
                        onClick={() => handleCategorySelect('')}
                        className={`text-left cursor-pointer hover:text-indigo-600 ${!selectedCategory ? 'text-indigo-600 font-bold' : 'text-gray-700'
                          }`}
                      >
                        All Books
                      </button>
                    </li>
                    {categories.map((cat) => (
                      <li key={cat._id}>
                        <button
                          type="button"
                          onClick={() => handleCategorySelect(cat.categoryName)}
                          className={`text-left cursor-pointer hover:text-indigo-600 ${selectedCategory === cat.categoryName
                            ? 'text-indigo-600 font-bold'
                            : 'text-gray-700'
                            }`}
                        >
                          {cat.categoryName}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">Language</h3>
                  <div className="space-y-2">
                    {languages.map((lang) => (
                      <label key={lang} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedLanguages.includes(lang)}
                          onChange={() => handleLanguageToggle(lang)}
                        />
                        <span>{lang}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">Price</h3>
                  <form onSubmit={handlePriceApply} className="space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Min"
                        value={minInput}
                        onChange={(e) => setMinInput(e.target.value)}
                        className="w-full border rounded px-3 py-2 text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={maxInput}
                        onChange={(e) => setMaxInput(e.target.value)}
                        className="w-full border rounded px-3 py-2 text-sm"
                      />
                    </div>
                    {priceError && <p className="text-xs text-red-600">{priceError}</p>}
                    <button
                      type="submit"
                      className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition cursor-pointer"
                    >
                      Apply
                    </button>
                  </form>
                </div>
              </div>
            </aside>

            {/* Products Area */}
              <main className="flex-1 min-w-0">
                {loading ? (
                  <div
                    className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-stretch"
                    aria-label="Loading books"
                  >
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col animate-pulse"
                      >
                        <div className="aspect-[2/3] bg-gray-200" />
                        <div className="p-2.5 sm:p-3 space-y-2">
                          <div className="h-4 w-12 bg-gray-200 rounded" />
                          <div className="h-4 w-full bg-gray-200 rounded" />
                          <div className="h-4 w-2/3 bg-gray-200 rounded" />
                          <div className="h-5 w-16 bg-gray-200 rounded mt-2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : products.length === 0 ? (
                  <EmptyState
                    title="No books found"
                    description="Try adjusting filters or check back later."
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-stretch">
                      {(showHomeBanner ? products.slice(0, 8) : products).map((product, index) => (
                        <BookCard
                          key={product._id}
                          product={product}
                          category={categoryMap.get(product.category)}
                          isWishlisted={wishlistIds.includes(product._id)}
                          onToggleWishlist={(id) => void handleWishlistToggle(id)}
                          linkQuery={data?.baseQuery ?? ''}
                          priority={index < 4}
                        />
                      ))}
                    </div>

                    {showHomeBanner && products.length > 8 && (
                      <>
                        <PromotionalBanner imageSrc={data?.homeBanner} />
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 items-stretch">
                          {products.slice(8).map((product) => (
                            <BookCard
                              key={product._id}
                              product={product}
                              category={categoryMap.get(product.category)}
                              isWishlisted={wishlistIds.includes(product._id)}
                              onToggleWishlist={(id) => void handleWishlistToggle(id)}
                              linkQuery={data?.baseQuery ?? ''}
                            />
                          ))}
                        </div>
                      </>
                    )}

                    <Pagination
                      currentPage={data?.currentPage ?? 1}
                      totalPages={data?.totalPages ?? 1}
                      onPageChange={handlePageChange}
                    />
                  </>
                )}
              </main>
          </div>
        </div>
    </MainLayout>
  );
}
