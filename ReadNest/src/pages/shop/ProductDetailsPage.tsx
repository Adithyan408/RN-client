import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { MainLayout } from '../../components/layout/MainLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { incrementCartCount, setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import { cartService } from '../../services/cart.service';
import { productService } from '../../services/product.service';
import { wishlistService } from '../../services/wishlist.service';
import type { ProductDetailsResponse } from '../../types/book.types';
import { FALLBACK_BOOK_IMAGE, formatCurrency, resolveImageUrl } from '../../utils/formatters';
import { getEffectiveOfferPricing } from '../../utils/offer';

export function ProductDetailsPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();

  const productId = searchParams.get('id');
  const [data, setData] = useState<ProductDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState('');
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!productId) {
      navigate('/', { replace: true });
      return;
    }

    let active = true;
    productService
      .getProductDetails(productId)
      .then((res) => {
        if (!active) return;
        if (!res.product) {
          navigate('/', { replace: true });
          return;
        }
        setData(res);
        setSelectedImage(res.product.productImage?.[0] ?? FALLBACK_BOOK_IMAGE);
        setIsWishlisted((res.wishlistProducts ?? []).includes(res.product._id));
        dispatch(setUser(res.user ?? null));
        dispatch(setCartCount(res.cartCount ?? 0));
      })
      .catch((err) => {
        if (!active) return;
        if (isUnauthorizedError(err)) {
          navigate('/login', { replace: true });
        } else {
          navigate('/', { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId, dispatch, navigate]);

  const handleToggleWishlist = async () => {
    if (!data?.product) return;
    try {
      const res = await wishlistService.toggleWishlist(data.product._id);
      if (res.success) {
        setIsWishlisted(Boolean(res.inWishlist));
        showToast(
          res.inWishlist ? 'Added to wishlist' : 'Removed from wishlist',
          'success',
        );
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        navigate('/login');
      } else {
        showToast('Failed to update wishlist', 'error');
      }
    }
  };

  const handleAddToCart = async () => {
    if (!data?.product) return;
    try {
      setAddingToCart(true);
      const res = await cartService.addToCart(data.product._id);
      if (res.success) {
        dispatch(incrementCartCount(1));
        const result = await Swal.fire({
          icon: 'success',
          title: 'Added to Cart',
          text: `${data.product.productName} has been added to your cart.`,
          showCancelButton: true,
          confirmButtonText: 'Go to Cart',
          cancelButtonText: 'Continue Shopping',
          confirmButtonColor: '#2563eb',
        });
        if (result.isConfirmed) {
          navigate('/cart');
        }
      } else {
        showToast(res.message || 'Unable to add item to cart', 'error');
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        navigate('/login');
      } else {
        showToast(extractErrorMessage(err, 'Unable to add item to cart'), 'error');
      }
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading || !data) {
    return (
      <MainLayout>
        <LoadingSpinner fullPage message="Loading book details..." />
      </MainLayout>
    );
  }

  const { product, similarProducts, isProductListed, isCategoryListed, breadcrumbs } = data;
  const isOutOfStock = product.stock <= 0;
  const isUnlisted = isProductListed === false || isCategoryListed === false;
  const isDisabled = isOutOfStock || isUnlisted || addingToCart;
  const images = product.productImage?.length ? product.productImage : [FALLBACK_BOOK_IMAGE];
  const { hasOffer, bestDiscount, offerPrice } = getEffectiveOfferPricing(product);

  return (
    <MainLayout>
      <main className="max-w-7xl mx-auto px-4 py-4 lg:py-8">
        <Breadcrumbs items={breadcrumbs ?? []} />

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-blue-600 font-bold text-sm flex items-center gap-2 mb-6 cursor-pointer"
        >
          <i className="fas fa-arrow-left" /> BACK
        </button>

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* Left Column: Image Gallery & Add to Cart */}
          <div className="w-full lg:w-1/2 lg:sticky lg:top-[calc(var(--navbar-height,80px)+1rem)] h-max">
            <div className="flex flex-col-reverse md:flex-row gap-4">
              <div className="flex flex-row md:flex-col gap-3 overflow-x-auto md:overflow-y-auto no-scrollbar pb-2 md:pb-0">
                {images.map((img, index) => (
                  <img
                    key={`${img}-${index}`}
                    src={resolveImageUrl(img)}
                    alt={`${product.productName} view ${index + 1}`}
                    onClick={() => setSelectedImage(img)}
                    className={`w-16 h-20 sm:w-20 sm:h-28 object-cover rounded-lg cursor-pointer flex-shrink-0 transition-all ${
                      selectedImage === img
                        ? 'ring-2 ring-blue-600 border-blue-600'
                        : 'border border-gray-200 opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>

              <div className="flex-1 relative bg-white rounded-2xl border border-gray-100 p-4 sm:p-8 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => void handleToggleWishlist()}
                  className="absolute top-4 right-4 bg-white/90 backdrop-blur shadow-md p-2.5 rounded-full z-20 active:scale-90 transition cursor-pointer"
                >
                  <i
                    className={`${
                      isWishlisted
                        ? 'fa-solid fa-heart text-red-500'
                        : 'fa-regular fa-heart text-gray-400'
                    } text-xl`}
                  />
                </button>

                <div
                  className="relative w-full aspect-[3/4] max-h-[340px] sm:max-h-[440px] lg:max-h-[500px] overflow-hidden rounded-lg"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    setZoomOrigin({ x, y });
                  }}
                  onMouseLeave={() => setZoomOrigin(null)}
                >
                  <img
                    src={resolveImageUrl(selectedImage)}
                    alt={product.productName}
                    style={
                      zoomOrigin
                        ? {
                            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                            transform: 'scale(1.65)',
                          }
                        : undefined
                    }
                    className="w-full h-full object-contain rounded-lg transition-transform duration-150"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              <button
                type="button"
                disabled={isDisabled}
                onClick={() => void handleAddToCart()}
                className={`col-span-2 py-4 rounded-xl font-bold transition shadow-lg flex items-center justify-center gap-2 ${
                  isDisabled
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 cursor-pointer'
                }`}
              >
                <i className="fa-solid fa-cart-shopping" />
                <span>
                  {isOutOfStock
                    ? 'OUT OF STOCK'
                    : isUnlisted
                      ? 'CURRENTLY UNAVAILABLE'
                      : addingToCart
                        ? 'ADDING...'
                        : 'ADD TO CART'}
                </span>
              </button>
            </div>
          </div>

          {/* Right Column: Book Metadata */}
          <div className="w-full lg:w-1/2 space-y-8 min-w-0">
            <div className="bg-white p-5 sm:p-6 lg:p-0 rounded-2xl lg:bg-transparent">
              <h1 className="text-2xl lg:text-4xl font-black text-gray-900 leading-tight mb-2 break-words">
                {product.productName}
              </h1>
              <p className="text-blue-600 font-bold text-lg mb-4">
                By {product.author || 'Unknown Author'}
              </p>

              <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                {isOutOfStock ? (
                  <>
                    <span className="text-2xl sm:text-3xl font-black text-gray-400 line-through">
                      {formatCurrency(product.regularPrice)}
                    </span>
                    <span className="bg-red-100 text-red-600 px-4 py-1 rounded-full text-xs font-black uppercase">
                      Out of Stock
                    </span>
                  </>
                ) : hasOffer && offerPrice !== null ? (
                  <>
                    <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-red-600">
                      {formatCurrency(offerPrice)}
                    </span>
                    <span className="text-lg sm:text-xl text-gray-400 line-through">
                      {formatCurrency(product.regularPrice)}
                    </span>
                    {bestDiscount > 0 && (
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-xs font-black">
                        {bestDiscount}% OFF
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900">
                    {formatCurrency(product.regularPrice)}
                  </span>
                )}
                <div className="rating-badge">{product.rating || '4.5'} ★</div>
              </div>

              {product.stock > 0 && product.stock < 10 && (
                <p className="text-orange-600 font-bold text-xs mt-3 uppercase tracking-wider italic">
                  Only {product.stock} items left!
                </p>
              )}
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-100">
              <h3 className="font-black text-gray-900 uppercase tracking-widest text-xs mb-4">
                Product Details
              </h3>
              <div className="grid grid-cols-2 gap-y-4 text-sm">
                <div className="text-gray-400">Language</div>
                <div className="font-bold text-gray-700">{product.language || '—'}</div>
                <div className="text-gray-400">Publisher</div>
                <div className="font-bold text-gray-700">{product.publisher || '—'}</div>
                <div className="text-gray-400">ISBN</div>
                <div className="font-bold text-gray-700">{product.isbnNumber || '—'}</div>
                <div className="text-gray-400">Pages</div>
                <div className="font-bold text-gray-700">{product.pages || '—'}</div>
              </div>
            </div>

            <div className="max-w-none text-gray-600">
              <h3 className="text-gray-900 font-black uppercase tracking-widest text-xs mb-2">
                Synopsis
              </h3>
              <p className="leading-relaxed text-sm">{product.description}</p>
            </div>
          </div>
        </div>

        {similarProducts && similarProducts.length > 0 && (
          <div className="mt-16 bg-white p-6 lg:p-10 rounded-3xl shadow-sm border border-gray-100">
            <h2 className="text-2xl font-black text-gray-900 mb-8">You might also like</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-8">
              {similarProducts.slice(0, 4).map((similar) => {
                const simPricing = getEffectiveOfferPricing(similar);
                return (
                  <button
                    key={similar._id}
                    type="button"
                    onClick={() => navigate(`/product?id=${similar._id}`)}
                    className="group cursor-pointer text-left flex flex-col h-full min-w-0 overflow-hidden"
                  >
                    <div className="aspect-[2/3] bg-gray-50 rounded-xl overflow-hidden mb-3 border border-gray-100 p-4 flex items-center justify-center">
                      <img
                        src={resolveImageUrl(similar.productImage?.[0])}
                        alt={similar.productName}
                        className="max-h-full max-w-full object-contain group-hover:scale-110 transition duration-500"
                      />
                    </div>
                    <h4 className="font-bold text-gray-800 text-xs sm:text-sm line-clamp-2 break-words min-h-[2.25rem]">
                      {similar.productName}
                    </h4>
                    <div className="mt-1 flex items-center gap-2">
                      {simPricing.hasOffer && simPricing.offerPrice !== null ? (
                        <>
                          <span className="text-xs text-gray-400 line-through">
                            {formatCurrency(similar.regularPrice)}
                          </span>
                          <span className="text-red-600 font-bold text-sm">
                            {formatCurrency(simPricing.offerPrice)}
                          </span>
                        </>
                      ) : (
                        <span className="text-blue-600 font-black text-sm">
                          {formatCurrency(similar.regularPrice)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </MainLayout>
  );
}
