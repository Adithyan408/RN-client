import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Product } from '../../types/book.types';
import { FALLBACK_BOOK_IMAGE, formatCurrency, resolveImageUrl } from '../../utils/formatters';
import { getEffectiveOfferPricing } from '../../utils/offer';

interface BookCardProps {
  product: Product;
  category?: Category | null;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  linkQuery?: string;
  priority?: boolean;
}

export function BookCard({
  product,
  category,
  isWishlisted = false,
  onToggleWishlist,
  linkQuery = '',
  priority = false,
}: BookCardProps) {
  const { hasOffer, offerPrice } = getEffectiveOfferPricing(product, category);
  const isOutOfStock = Number(product.stock ?? 0) <= 0;
  const handleWishlistClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist?.(product._id);
  };

  const targetUrl = `/product?id=${product._id}${linkQuery ? `&${linkQuery}` : ''}`;

  return (
    <Link
      to={targetUrl}
      className="bg-white rounded-xl shadow-sm hover:shadow-lg transition overflow-hidden group flex flex-col h-full"
    >
      <div className="relative aspect-[2/3] bg-gray-100 overflow-hidden shrink-0">
        {product.productImage && product.productImage.length > 0 ? (
          <img
            src={resolveImageUrl(product.productImage[0], FALLBACK_BOOK_IMAGE)}
            alt={product.productName}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            className={`w-full h-full object-cover group-hover:scale-105 transition duration-300 ${
              isOutOfStock ? 'opacity-80' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <i className="fas fa-book text-3xl text-gray-400" />
          </div>
        )}

        {isOutOfStock && (
          <span className="absolute top-2 left-2 bg-red-600/90 text-white text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md shadow-sm">
            Out of Stock
          </span>
        )}

        {onToggleWishlist && (
          <button
            type="button"
            onClick={handleWishlistClick}
            className="absolute top-2 right-2 bg-white/90 backdrop-blur w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full shadow hover:scale-105 transition cursor-pointer"
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            {isWishlisted ? (
              <i className="fa-solid fa-heart text-red-500 text-sm sm:text-base" />
            ) : (
              <i className="fa-regular fa-heart text-gray-600 text-sm sm:text-base" />
            )}
          </button>
        )}
      </div>

      <div className="p-2.5 sm:p-3 flex flex-col flex-1 min-w-0">
        <span className="rating-badge w-fit mb-1">
          {product.rating || '4.5'} ★
        </span>

        <h3 className="text-xs sm:text-sm font-semibold text-gray-800 line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] mb-1.5 leading-snug break-words">
          {product.productName}
        </h3>

        <div className="mt-auto flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          {hasOffer && offerPrice !== null ? (
            <>
              <span className="text-xs text-gray-400 line-through">
                {formatCurrency(product.regularPrice)}
              </span>
              <span className="text-base sm:text-lg font-bold text-red-600">
                {formatCurrency(offerPrice)}
              </span>
            </>
          ) : (
            <span className="text-base sm:text-lg font-bold text-gray-900">
              {formatCurrency(product.regularPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
