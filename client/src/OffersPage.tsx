import React from 'react';
import { ArrowRight, Clock, Gift, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_ORIGIN = API.replace(/\/api\/?$/, '');
const imageUrl = (src?: string) => {
  if (!src) return '';
  return src.startsWith('http') || src.startsWith('/assets/') || src.startsWith('/images/')
    ? src
    : `${API_ORIGIN}${src.startsWith('/') ? '' : '/'}${src}`;
};
const drinkFallback = (name: string) => {
  const lower = String(name || '').toLowerCase();
  if (/strawberry|berry/.test(lower)) return '/assets/strawberry-milk-tea.jpg';
  if (/mango|passion|fruit|lemon|mojito/.test(lower)) return '/assets/mango-fruit-tea.jpg';
  if (/matcha|green tea/.test(lower)) return '/assets/category-special.jpg';
  if (/coffee|latte|americano/.test(lower)) return '/assets/category-coffee.jpg';
  if (/taro|purple/.test(lower)) return '/assets/drink-taro.jpg';
  if (/oreo|cookie/.test(lower)) return '/assets/drink-oreo.jpg';
  return '/assets/drink-classic-milk.jpg';
};
const money = (value: number) => Number(value || 0).toFixed(2);

type Offer = {
  _id: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed';
  value: number;
  active?: boolean;
  startsAt?: string;
  endsAt?: string;
  products?: any[];
  categories?: any[];
  image?: string;
};

export default function OffersPage({ offers = [], products = [], loading, apiError, onRefresh, onProduct }: any) {
  const now = Date.now();
  const activeOffers = (offers as Offer[]).filter((offer) => {
    const starts = offer.startsAt ? new Date(offer.startsAt).getTime() : 0;
    const ends = offer.endsAt ? new Date(offer.endsAt).getTime() : Number.POSITIVE_INFINITY;
    return offer.active !== false && starts <= now && ends >= now;
  });

  const offerRows = activeOffers.flatMap((offer) => {
    const productIds = (offer.products || []).map((item: any) => String(item?._id || item));
    const categoryIds = (offer.categories || []).map((item: any) => String(item?._id || item));
    return products
      .filter((product: any) => {
        const priceExists = ['medium', 'small', 'large'].some((size) => Number(product.prices?.[size]) > 0);
        const categoryId = String(product.category?._id || product.category || '');
        return product.active !== false && product.available === true && priceExists &&
          (!productIds.length || productIds.includes(String(product._id))) &&
          (!categoryIds.length || categoryIds.includes(categoryId));
      })
      .map((product: any) => ({ offer, product }));
  });

  const highestPercentage = offerRows.reduce((max: number, row: any) =>
    row.offer.type === 'percentage' ? Math.max(max, Math.min(100, Math.max(0, Number(row.offer.value) || 0))) : max, 0);

  return (
    <section className="page-wrap offers-page offers-redesign">
      <div className="offers-redesign-hero">
        <img className="offers-redesign-hero-image" src="/images/hero-slides/home-premium-slide-01.jpg" alt="SIP TEA drinks served in a warm café" />
        <div className="offers-redesign-hero-shade" />
        <div className="offers-redesign-hero-copy">
          <span className="offers-redesign-badge"><Gift size={16} /> Special Offers</span>
          <h1>Special Offers,<br /><em>Better Sips.</em></h1>
          <p>Enjoy your favorite SIP TEA drinks with special deals.</p>
          <a className="btn offers-explore-button" href="#offers-list">Explore Offers <ArrowRight size={17} /></a>
        </div>
        {highestPercentage > 0 && <strong className="offers-redesign-max-badge">Up to <b>{highestPercentage}%</b> OFF</strong>}
      </div>

      <section id="offers-list" className="offers-list-section" aria-labelledby="offers-list-heading">
        <div className="offers-list-heading">
          <span className="offers-list-kicker"><i /><b><Gift size={19} /> Our Offers</b><i /></span>
          <h2 id="offers-list-heading">Don’t Miss These Amazing Deals!</h2>
          <p>Grab these limited-time offers and enjoy more for less.</p>
        </div>

        {loading ? (
          <div className="offers-redesign-state" role="status">Loading the latest SIP TEA offers…</div>
        ) : apiError ? (
          <div className="offers-redesign-state offers-redesign-error" role="alert">
            <h3>Offers are temporarily unavailable</h3>
            <p>We could not load the latest offers from SIP TEA.</p>
            <button type="button" className="btn offers-order-button" onClick={onRefresh}>Try again</button>
          </div>
        ) : offerRows.length ? (
          <div className="offers-redesign-grid">
            {offerRows.map(({ offer, product }: any) => {
              const basePrice = Number(product.prices?.medium) || Number(product.prices?.small) || Number(product.prices?.large) || 0;
              const percentage = offer.type === 'percentage' ? Math.min(100, Math.max(0, Number(offer.value) || 0)) : 0;
              const discountedPrice = Math.max(0, basePrice * (1 - percentage / 100));
              const photo = imageUrl(product.image || offer.image || drinkFallback(product.name));
              const limitedTime = Boolean(offer.endsAt && Number.isFinite(new Date(offer.endsAt).getTime()));

              return (
                <article className="offers-redesign-card" key={`${offer._id}-${product._id}`}>
                  <div className="offers-redesign-photo">
                    <img src={photo} alt={product.name} loading="lazy" onError={(event) => {
                      const target = event.currentTarget;
                      const fallback = imageUrl(drinkFallback(product.name));
                      if (target.dataset.fallbackApplied) target.removeAttribute('src');
                      else {
                        target.dataset.fallbackApplied = 'true';
                        target.src = fallback;
                      }
                    }} />
                    <span className="offers-redesign-discount">
                      {offer.type === 'percentage' ? `${percentage}% OFF` : `$${money(Number(offer.value))} OFF`}
                    </span>
                  </div>
                  <div className="offers-redesign-card-body">
                    <span className="offers-redesign-offer-name"><Tag size={13} /> {offer.name}</span>
                    <h3>{product.name}</h3>
                    <p>{offer.description || product.description || 'A SIP TEA favorite, prepared for your day.'}</p>
                    <div className="offers-redesign-prices">
                      <del>${money(basePrice)}</del>
                      {percentage > 0
                        ? <strong>${money(discountedPrice)}</strong>
                        : <small>Discount applied at checkout</small>}
                    </div>
                    <div className="offers-redesign-card-footer">
                      {limitedTime && <span className="offers-limited-label"><Clock size={14} /> Limited-time offer</span>}
                      <button type="button" className="btn offers-order-button" onClick={() => onProduct(product)}>
                        Order Now <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="offers-redesign-empty">
            <img src="/assets/drink-classic-milk.jpg" alt="Classic SIP TEA milk tea" />
            <div>
              <span className="offers-empty-kicker">A LITTLE SOMETHING IS BREWING</span>
              <h3>No Offers Available Right Now!</h3>
              <p>Something delicious is coming soon. Stay tuned for exciting SIP TEA deals and special discounts!</p>
              <Link className="btn offers-order-button" to="/menu">Explore Our Menu <ArrowRight size={16} /></Link>
            </div>
          </div>
        )}
      </section>
    </section>
  );
}
