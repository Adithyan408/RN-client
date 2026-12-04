import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Product } from '../../types/book.types';
import { formatCurrency } from '../../utils/formatters';
import { getEffectiveOfferPricing } from '../../utils/offer';

interface BookCardProps {
  product: Product;
  category?: Category | null;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  linkQuery?: string;
}

export function BookCard({
  product,
  category,
  isWishlisted = false,
  onToggleWishlist,
  linkQuery = '',
}: BookCardProps) {
  const { hasOffer, offerPrice } = getEffectiveOfferPricing(product, category);
  const handleWishlistClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist?.(product._id);
  };

  const targetUrl = `/product?id=${product._id}${linkQuery ? `&${linkQuery}` : ''}`;

  return (
    <Link
      to={targetUrl}
      className="bg-white rounded-xl shadow-sm hover:shadow-lg transition overflow-hidden group flex flex-col"
    >
      <div className="relative aspect-[2/3] bg-gray-100 overflow-hidden">
        {product.productImage && product.productImage.length > 0 ? (
          <img
            src={product.productImage[0]}
            alt={product.productName}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <i className="fas fa-book text-3xl text-gray-400" />
          </div>
        )}

        {onToggleWishlist && (
          <button
            type="button"
            onClick={handleWishlistClick}
            className="absolute top-2 right-2 bg-white/90 backdrop-blur p-2 rounded-full shadow hover:scale-105 transition cursor-pointer"
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            {isWishlisted ? (
              <i className="fa-solid fa-heart text-red-500" />
            ) : (
              <i className="fa-regular fa-heart text-gray-600" />
            )}
          </button>
        )}
      </div>

      <div className="p-3 flex flex-col flex-1">
        <span className="rating-badge w-fit mb-1">
          {product.rating || '4.5'} ★
        </span>

        <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 mb-1">
          {product.productName}
        </h3>

        <div className="mt-auto">
          {hasOffer && offerPrice !== null ? (
            <>
              <span className="text-xs text-gray-400 line-through">
                {formatCurrency(product.regularPrice)}
              </span>
              <span className="ml-2 text-lg font-bold text-red-600">
                {formatCurrency(offerPrice)}
              </span>
            </>
          ) : (
            <span className="text-lg font-bold text-gray-900">
              {formatCurrency(product.regularPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
