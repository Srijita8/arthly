import type { CatalogCategory, CatalogProduct, ProductDeal, SelectedGoal } from '../src/types/arthly';

export const CATALOG_CATEGORIES: Array<'All' | CatalogCategory>;
export const CATEGORY_ICON: Record<CatalogCategory, string>;
export const PRODUCT_CATALOG: CatalogProduct[];
export function fallbackImageFor(category: string, name?: string): string;
export function getProductById(id: string): CatalogProduct | null;
export function getDealsForGoal(goal: SelectedGoal): ProductDeal[];
export function createGoalFromProduct(
  product: CatalogProduct | null,
  overrides?: Partial<SelectedGoal>
): SelectedGoal;
