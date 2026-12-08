import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { PromotionalBanner } from '../../components/banners/PromotionalBanner';
import { BookCard } from '../../components/books/BookCard';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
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
        dispatch(setUser(res.user ?? null));
        dispatch(setCartCount(res.cartCount ?? 0));
      })
      .catch(() => {
        if (active) showToast('Failed to load catalog.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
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

  const categories = data?.categories ?? [];
  const categoryMap = new Map(categories.map((cat) => [cat.categoryName, cat]));
  const languages = data?.languages ?? [];
  const products = data?.products ?? [];
  const showHomeBanner = Boolean(data?.isHome && data?.homeBanner);

  return (
    <MainLayout>
      {/* Mobile Category Bar */}
      <div className="lg:hidden bg-white border-b px-3 py-2 overflow-x-auto no-scrollbar">
        <div className="flex gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => handleCategorySelect('')}
            className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${!selectedCategory ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-800'
              }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => handleCategorySelect(cat.categoryName)}
              className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${selectedCategory === cat.categoryName
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-800'
                }`}
            >
              {cat.categoryName}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Sort + Language */}
      <div className="lg:hidden bg-white px-3 py-3 border-b flex gap-3">
        <select
          value={selectedSort}
          onChange={(e) => handleSortChange(e.target.value)}
          className="w-1/2 border rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Sort By</option>
          <option value="priceAsc">Price: Low → High</option>
          <option value="priceDesc">Price: High → Low</option>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>

        <select
          value={selectedLanguages[0] ?? ''}
          onChange={(e) => handleLanguageToggle(e.target.value, true)}
          className="w-1/2 border rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Language</option>
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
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
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Desktop Filter Sidebar */}
              <aside className="hidden lg:block w-64 shrink-0 lg:sticky lg:top-24 lg:self-start">
                <div className="bg-white p-6 rounded-lg shadow-sm space-y-8 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto no-scrollbar">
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
              <main className="flex-1">
                {loading ? (
                  <LoadingSpinner message="Loading books..." />
                ) : products.length === 0 ? (
                  <EmptyState
                    title="No books found"
                    description="Try adjusting filters or check back later."
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                      {(showHomeBanner ? products.slice(0, 8) : products).map((product) => (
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

                    {showHomeBanner && products.length > 8 && (
                      <>
                        <PromotionalBanner imageSrc={data?.homeBanner} />
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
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
