/**
 * The store catalog nests sub-categories under main categories. The aisles, filters and tiles work on one
 * list per category, so sub-category products are moved up into their main category. A flat answer passes through.
 */
export function normalizeCatalog(catalog) {
  const categories = (catalog?.categories || []).map(({ subCategories = [], ...category }) => {
    const products = [...(category.products || []), ...subCategories.flatMap((s) => s.products || [])]
      .map((p) => ({ ...p, category: category._id }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { ...category, productCount: products.length, products };
  });
  return { ...catalog, categories };
}
