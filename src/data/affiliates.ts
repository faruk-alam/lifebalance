/**
 * Centralised affiliate product data.
 *
 * Rules (see docs/AFFILIATES.md):
 * - Only add products you have genuinely evaluated; never invent reviews, ratings, prices or availability.
 * - Use the exact tracking URL issued by the network/merchant you were approved for.
 * - Do not include prices: they change and would become misleading. Link to the merchant instead.
 * - Update `lastChecked` whenever you verify the link and product details.
 */
export type ProductCategory = 'sleep' | 'fitness' | 'productivity';
export type AffiliateNetwork = 'amazon' | 'awin' | 'impact' | 'cj' | 'direct' | 'other';

export interface AffiliateProduct {
  /** Lowercase slug, also used (alone) as the analytics merchant/product identifier. */
  id: string;
  category: ProductCategory;
  /** Sub-section on the product page, e.g. "Sleep masks". Must match a section title in the page's criteria. */
  section: string;
  name: string;
  merchant: string;
  network: AffiliateNetwork;
  /** Affiliate tracking URL. Rendered with rel="sponsored noopener". */
  url: string;
  bestFor: string;
  pros: string[];
  cons: string[];
  /** ISO date the details and link were last verified. */
  lastChecked: string;
}

export const AFFILIATE_PRODUCTS: AffiliateProduct[] = [
  // Intentionally empty until real affiliate approvals exist. Example shape:
  // {
  //   id: 'example-sleep-mask',
  //   category: 'sleep',
  //   section: 'Sleep masks',
  //   name: 'Example Contoured Sleep Mask',
  //   merchant: 'Example Store',
  //   network: 'awin',
  //   url: 'https://www.awin1.com/cread.php?...',
  //   bestFor: 'Side sleepers who want no pressure on the eyes',
  //   pros: ['Contoured cups', 'Adjustable strap'],
  //   cons: ['Bulkier than flat masks'],
  //   lastChecked: '2026-12-01',
  // },
];

export function productsFor(category: ProductCategory, section?: string): AffiliateProduct[] {
  return AFFILIATE_PRODUCTS.filter((p) => p.category === category && (!section || p.section === section));
}
