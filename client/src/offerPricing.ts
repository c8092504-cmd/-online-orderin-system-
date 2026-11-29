type OfferLine = {
  product: any;
  size?: string;
  quantity?: number;
  addons?: any[];
};

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const offerIsActiveNow = (offer: any, now: number) => {
  if (offer?.active === false) return false;
  const startsAt = offer?.startsAt ? new Date(offer.startsAt).getTime() : 0;
  const endsAt = offer?.endsAt ? new Date(offer.endsAt).getTime() : Number.POSITIVE_INFINITY;
  return startsAt <= now && endsAt >= now;
};

const offerMatchesProduct = (offer: any, product: any) => {
  const products = Array.isArray(offer?.products) ? offer.products : [];
  const categories = Array.isArray(offer?.categories) ? offer.categories : [];
  const productId = String(product?._id || '');
  const categoryId = String(product?.category?._id || product?.category || '');
  const matchesProduct = !products.length || products.some((item: any) => String(item?._id || item) === productId);
  const matchesCategory = !categories.length || categories.some((item: any) => String(item?._id || item) === categoryId);
  return matchesProduct && matchesCategory;
};

/** Mirrors the server's single-best-active-offer calculation for customer estimates. */
export function calculateOfferDiscount(lines: OfferLine[] = [], offers: any[] = [], now = Date.now()) {
  let bestDiscount = 0;
  for (const offer of offers) {
    if (!offerIsActiveNow(offer, now)) continue;
    const eligibleSubtotal = roundMoney(lines.reduce((sum, line) => {
      if (!offerMatchesProduct(offer, line.product)) return sum;
      const basePrice = Number(line.product?.prices?.[line.size || 'medium']);
      if (!Number.isFinite(basePrice) || basePrice <= 0) return sum;
      const addonTotal = (Array.isArray(line.addons) ? line.addons : []).reduce((n, addon) => n + Number(addon?.price || 0), 0);
      const quantity = Math.max(1, Number(line.quantity) || 1);
      return sum + roundMoney((basePrice + addonTotal) * quantity);
    }, 0));
    if (!eligibleSubtotal) continue;
    const value = Number(offer.value);
    if (!Number.isFinite(value) || value <= 0) continue;
    const proposed = roundMoney(offer.type === 'percentage' ? eligibleSubtotal * value / 100 : value);
    if (proposed > bestDiscount) bestDiscount = Math.min(eligibleSubtotal, proposed);
  }
  return roundMoney(bestDiscount);
}

