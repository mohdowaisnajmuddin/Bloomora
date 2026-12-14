import type { CartItem } from '../types';

export const CART_STORAGE_KEY = 'bloomora_cart_v1';

interface LegacyCartItem {
  productId?: unknown;
  name?: unknown;
  sku?: unknown;
  unitPriceCents?: unknown;
  price?: unknown;
  image?: unknown;
  quantity?: unknown;
}

export function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    const normalized: CartItem[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const candidate = entry as LegacyCartItem;
      if (typeof candidate.productId !== 'string' || typeof candidate.name !== 'string') continue;

      const rawQty = Number(candidate.quantity);
      if (!Number.isFinite(rawQty) || rawQty <= 0) continue;
      const quantity = Math.max(1, Math.min(20, Math.round(rawQty)));

      let unitPriceCents = 2150;
      if (
        typeof candidate.unitPriceCents === 'number' &&
        Number.isFinite(candidate.unitPriceCents)
      ) {
        unitPriceCents = Math.max(0, Math.round(candidate.unitPriceCents));
      } else if (typeof candidate.price === 'number' && Number.isFinite(candidate.price)) {
        unitPriceCents = Math.max(0, Math.round(candidate.price * 100));
      }

      const existing = normalized.find((i) => i.productId === candidate.productId);
      if (existing) {
        existing.quantity = Math.min(20, existing.quantity + quantity);
      } else {
        normalized.push({
          productId: candidate.productId,
          name: candidate.name,
          sku: typeof candidate.sku === 'string' ? candidate.sku : '',
          unitPriceCents,
          image: typeof candidate.image === 'string' ? candidate.image : '',
          quantity,
        });
      }
    }
    return normalized;
  } catch {
    return [];
  }
}
