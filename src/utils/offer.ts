import type { Category, Product, ProductOffer } from '../types/book.types';

const resolveOfferFields = (
  entity:
    | {
        offer?: ProductOffer | number | null;
        offerStart?: string | null;
        offerEnd?: string | null;
      }
    | null
    | undefined,
): { offerPercent: number; startRaw?: string | null; endRaw?: string | null } => {
  if (!entity || entity.offer === null || entity.offer === undefined) {
    return { offerPercent: 0 };
  }

  if (typeof entity.offer === 'number') {
    return {
      offerPercent: entity.offer,
      startRaw: entity.offerStart ?? null,
      endRaw: entity.offerEnd ?? null,
    };
  }

  if (!entity.offer.isOffer) {
    return { offerPercent: 0 };
  }

  return {
    offerPercent: Number(entity.offer.discountValue ?? 0),
    startRaw: entity.offer.startDate ?? entity.offerStart ?? null,
    endRaw: entity.offer.endDate ?? entity.offerEnd ?? null,
  };
};

export const getActiveProductOffer = (product: Product | null | undefined): number => {
  const { offerPercent, startRaw, endRaw } = resolveOfferFields(product);
  if (!product || !offerPercent || offerPercent <= 0) return 0;

  const now = new Date();
  const start = startRaw ? new Date(startRaw) : null;
  const end = endRaw ? new Date(endRaw) : null;

  const validStart = start instanceof Date && !Number.isNaN(start.getTime());
  const validEnd = end instanceof Date && !Number.isNaN(end.getTime());

  if (!validStart && !validEnd) return offerPercent;
  if (validStart && !validEnd && start) return now >= start ? offerPercent : 0;
  if (!validStart && validEnd && end) return now <= end ? offerPercent : 0;
  if (validStart && validEnd && start && end && now >= start && now <= end) return offerPercent;

  return 0;
};

export const getActiveCategoryOffer = (category: Category | null | undefined): number => {
  const { offerPercent, startRaw, endRaw } = resolveOfferFields(category);
  if (!category || !offerPercent || offerPercent <= 0) return 0;

  const now = new Date();
  const start = startRaw ? new Date(startRaw) : null;
  const end = endRaw ? new Date(endRaw) : null;

  const validStart = start instanceof Date && !Number.isNaN(start.getTime());
  const validEnd = end instanceof Date && !Number.isNaN(end.getTime());

  if (!validStart && !validEnd) return offerPercent;
  if (validStart && !validEnd && start) return now >= start ? offerPercent : 0;
  if (!validStart && validEnd && end) return now <= end ? offerPercent : 0;
  if (validStart && validEnd && start && end && now >= start && now <= end) return offerPercent;

  return 0;
};

export const getEffectiveOfferPricing = (
  product: Product,
  category?: Category | null,
): { hasOffer: boolean; bestDiscount: number; offerPrice: number | null } => {
  const productOffer = getActiveProductOffer(product);
  const categoryOffer = getActiveCategoryOffer(category);
  const computedBestDiscount = Math.max(productOffer, categoryOffer);

  if (computedBestDiscount > 0) {
    const computedOfferPrice = Math.round(
      product.regularPrice - (product.regularPrice * computedBestDiscount) / 100,
    );
    return {
      hasOffer: computedOfferPrice < product.regularPrice,
      bestDiscount: computedBestDiscount,
      offerPrice: computedOfferPrice,
    };
  }

  if (
    typeof product.offerPrice === 'number' &&
    product.offerPrice > 0 &&
    product.offerPrice < product.regularPrice
  ) {
    const inferredDiscount =
      product.bestDiscount ??
      Math.round(((product.regularPrice - product.offerPrice) / product.regularPrice) * 100);
    return {
      hasOffer: true,
      bestDiscount: inferredDiscount,
      offerPrice: product.offerPrice,
    };
  }

  return {
    hasOffer: false,
    bestDiscount: 0,
    offerPrice: null,
  };
};
