import { useState, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, Flame, Tag } from "lucide-react";
import ProductCard from "../../components/customer/ProductCard";
import ComboCard from "../../components/customer/ComboCard";
import ComboDetailModal from "../../components/customer/ComboDetailModal";
import CustomizerModal from "../../components/customer/CustomizerModal";
import CartDrawer from "../../components/customer/CartDrawer";
import Pagination from "../../components/common/Pagination";
import { useClientPagination } from "../../hooks/useClientPagination";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePageSize,
} from "../../hooks/useResponsivePageSize";
import { scrollToSectionTop } from "../../utils/scroll";
import { useCartStore } from "../../store/useCartStore";
import { useCatalogStore } from "../../store/useCatalogStore";

const COMBOS_CATEGORY_KEY = "combos";

export default function CustomerMenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const combosSectionRef = useRef(null);
  const productsSectionRef = useRef(null);

  const [selectedProductModal, setSelectedProductModal] = useState(null);
  const [selectedComboModal, setSelectedComboModal] = useState(null);
  const [modalSelectedSize, setModalSelectedSize] = useState(null);
  const [modalSelectedAddons, setModalSelectedAddons] = useState([]);

  const addCombo = useCartStore((state) => state.addCombo);
  const products = useCatalogStore((s) => s.products);
  const combos = useCatalogStore((s) => s.combos);
  const categories = useCatalogStore((s) => s.categories);
  const loading = useCatalogStore((s) => s.loading);
  const error = useCatalogStore((s) => s.error);
  const fetchCatalog = useCatalogStore((s) => s.fetchCatalog);

  const rawCategoryParam = searchParams.get("category") || "0";
  const isCombosOnly = rawCategoryParam === COMBOS_CATEGORY_KEY;
  const numericCategoryId = isCombosOnly ? 0 : Number(rawCategoryParam || 0);
  const selectedCategory = isCombosOnly
    ? COMBOS_CATEGORY_KEY
    : categories.some((category) => category.category_id === numericCategoryId)
      ? numericCategoryId
      : 0;

  const urlPage = Math.max(1, Number(searchParams.get("page") || 1));
  const combosPerPage = useResponsivePageSize(PAGE_SIZE_PRESETS.MENU_COMBOS);
  const productsPerPage = useResponsivePageSize(
    PAGE_SIZE_PRESETS.MENU_PRODUCTS,
  );

  const setSelectedCategory = (id) => {
    if (id === 0) {
      setSearchParams({});
    } else {
      setSearchParams({ category: String(id) });
    }
  };

  const setProductPageInUrl = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage <= 1) {
      next.delete("page");
    } else {
      next.set("page", String(nextPage));
    }
    setSearchParams(next, { preventScrollReset: true });
    scrollToSectionTop(productsSectionRef.current);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCombos = useMemo(() => {
    if (selectedCategory !== 0 && selectedCategory !== COMBOS_CATEGORY_KEY) {
      return [];
    }
    return combos.filter((combo) => {
      if (!normalizedQuery) return true;
      return (
        (combo.combo_name || "").toLowerCase().includes(normalizedQuery) ||
        (combo.description || "").toLowerCase().includes(normalizedQuery) ||
        (combo.badge || "").toLowerCase().includes(normalizedQuery)
      );
    });
  }, [combos, selectedCategory, normalizedQuery]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === COMBOS_CATEGORY_KEY) {
      return [];
    }
    return products.filter((prod) => {
      const matchesCategory =
        selectedCategory === 0 || prod.category_id === selectedCategory;
      const matchesSearch =
        normalizedQuery === "" ||
        (prod.product_name || "").toLowerCase().includes(normalizedQuery) ||
        (prod.description || "").toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, normalizedQuery]);

  const combosPager = useClientPagination(filteredCombos, combosPerPage);

  const totalProductPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / productsPerPage),
  );
  const currentProductPage = Math.min(urlPage, totalProductPages);
  const paginatedProducts = useMemo(() => {
    const start = (currentProductPage - 1) * productsPerPage;
    return filteredProducts.slice(start, start + productsPerPage);
  }, [filteredProducts, currentProductPage, productsPerPage]);

  const openCustomizer = (product) => {
    setSelectedProductModal(product);
    setModalSelectedSize(product.sizes?.[0] ?? null);
    setModalSelectedAddons([]);
  };

  const handleAddComboToCart = async (combo) => {
    const ok = await addCombo(combo);
    if (ok) {
      setIsCartOpen(true);
    }
  };

  const activeHeading =
    selectedCategory === COMBOS_CATEGORY_KEY
      ? "Combos & Deals"
      : categories.find((c) => c.category_id === selectedCategory)
          ?.category_name || "All Menu";

  const showCombosSection =
    filteredCombos.length > 0 &&
    (selectedCategory === 0 || selectedCategory === COMBOS_CATEGORY_KEY);
  const showProductsSection =
    filteredProducts.length > 0 && selectedCategory !== COMBOS_CATEGORY_KEY;
  const isCompletelyEmpty =
    !loading && filteredCombos.length === 0 && filteredProducts.length === 0;

  return (
    <div className="min-h-screen font-sans text-[var(--text-primary)] selection:bg-[var(--btn-primary-default)] selection:text-[var(--text-inverse)]">
      <div className="bg-[var(--bg-dark)] relative overflow-hidden py-12 lg:py-20">
        <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1920&q=80')] bg-cover bg-center"></div>
        <div className="relative z-10 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <div className="inline-flex items-center gap-2 bg-[var(--btn-primary-default)] px-3 py-1 rounded-full text-xs font-bold text-[var(--text-inverse)] my-4">
            <Flame size={14} /> 100% FRESH INGREDIENTS
          </div>
          <h1 className="text-4xl lg:text-6xl font-black text-[var(--text-inverse)] uppercase tracking-tight mb-4">
            Our Full Menu
          </h1>
          <p className="text-[var(--btn-secondary-default)] max-w-2xl mx-auto text-sm md:text-base font-medium">
            From sizzling smash burgers to extra crunchy hot wings and super
            value combo boxes. Everything is made to order and delivered piping
            hot.
          </p>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 flex-shrink-0">
          <div className="sticky top-[100px] bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-5 shadow-[var(--shadow-sm)]">
            <h3 className="font-black text-lg uppercase tracking-wider mb-4 flex items-center gap-2 border-b border-[var(--border-light)] pb-3 text-[var(--text-primary)]">
              <SlidersHorizontal
                size={18}
                className="text-[var(--btn-primary-default)]"
              />{" "}
              Categories
            </h3>

            <div className="space-y-1.5">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.category_id;
                return (
                  <div key={cat.category_id} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat.category_id)}
                      className={`w-full text-left px-4 py-3 rounded-md text-sm font-bold uppercase transition-all cursor-pointer ${
                        isActive
                          ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] shadow-[var(--shadow-md)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--btn-primary-default)]"
                      }`}
                    >
                      {cat.category_name}
                    </button>

                    {cat.category_id === 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(COMBOS_CATEGORY_KEY)}
                        className={`w-full text-left px-4 py-3 rounded-md text-sm font-bold uppercase transition-all cursor-pointer flex items-center justify-between ${
                          selectedCategory === COMBOS_CATEGORY_KEY
                            ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] shadow-[var(--shadow-md)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--btn-primary-default)]"
                        }`}
                      >
                        <span>Combos & Deals</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        <main className="flex-1 space-y-10">
          {error && (
            <div className="mb-6 border-2 border-[var(--status-error)] bg-[var(--bg-badge-discount)] p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-bold text-[var(--status-error)]">
                {error}
              </p>
              <button
                type="button"
                onClick={() => fetchCatalog(true)}
                className="rounded-full bg-[var(--btn-primary-default)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-inverse)] cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-2xl font-black uppercase tracking-tight text-[var(--text-primary)]">
              {activeHeading}
            </h2>

            <div className="relative w-full sm:w-72">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type="text"
                placeholder="Search cravings & combos..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  combosPager.setPage(1);
                  if (searchParams.get("page")) {
                    const next = new URLSearchParams(searchParams);
                    next.delete("page");
                    setSearchParams(next, { replace: true });
                  }
                }}
                className="w-full bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-secondary)] text-sm font-bold pl-10 pr-4 py-3 border-2 border-[var(--border-light)] rounded-full focus:outline-none focus:border-[var(--btn-primary-default)] shadow-[var(--shadow-sm)] transition-colors"
              />
            </div>
          </div>

          {loading && products.length === 0 && combos.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="h-96 animate-pulse border-2 border-[var(--border-light)] bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : isCompletelyEmpty ? (
            <div className="text-center py-20 bg-[var(--bg-surface)] border-2 border-dashed border-[var(--border-light)] rounded-xl">
              <p className="text-xl font-black text-[var(--text-secondary)] uppercase mb-2">
                No items found
              </p>
              <p className="text-sm text-[var(--text-secondary)] opacity-75">
                Try adjusting your search or category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(0);
                  setSearchQuery("");
                }}
                className="mt-6 px-6 py-2.5 bg-[var(--bg-subtle)] text-[var(--btn-primary-default)] font-bold text-xs uppercase rounded-full hover:bg-[var(--bg-main)] transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {/* Combos & Value Boxes Section */}
              {showCombosSection && (
                <section ref={combosSectionRef} className="space-y-4 scroll-mt-24">
                  {selectedCategory === 0 && (
                    <div className="flex items-center justify-between border-b-2 border-[var(--border-divider)] pb-3">
                      <div className="flex items-center gap-2">
                        <Tag
                          size={18}
                          className="text-[var(--btn-primary-default)]"
                        />
                        <h3 className="text-lg font-black uppercase tracking-tight text-[var(--text-primary)]">
                          Value Meal Combos ({filteredCombos.length})
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(COMBOS_CATEGORY_KEY)}
                        className="text-xs font-bold uppercase text-[var(--btn-primary-default)] hover:underline cursor-pointer"
                      >
                        View Only Combos
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    {combosPager.paginatedItems.map((combo) => (
                      <ComboCard
                        key={combo.combo_id}
                        combo={combo}
                        isOrderable={Boolean(combo.is_orderable)}
                        onAddCombo={handleAddComboToCart}
                        onViewDetails={setSelectedComboModal}
                      />
                    ))}
                  </div>
                  <Pagination
                    currentPage={combosPager.currentPage}
                    totalPages={combosPager.totalPages}
                    totalItems={combosPager.totalItems}
                    perPage={combosPager.perPage}
                    onPageChange={(nextPage) => {
                      combosPager.setPage(nextPage);
                      scrollToSectionTop(combosSectionRef.current);
                    }}
                  />
                </section>
              )}

              {/* Individual Menu Items Section */}
              {showProductsSection && (
                <section ref={productsSectionRef} className="space-y-4 scroll-mt-24">
                  {selectedCategory === 0 && showCombosSection && (
                    <div className="flex items-center justify-between border-b-2 border-[var(--border-divider)] pb-3">
                      <h3 className="text-lg font-black uppercase tracking-tight text-[var(--text-primary)]">
                        Menu Dishes ({filteredProducts.length})
                      </h3>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    {paginatedProducts.map((product) => (
                      <ProductCard
                        key={product.product_id}
                        product={product}
                        onCustomize={openCustomizer}
                      />
                    ))}
                  </div>
                  <Pagination
                    currentPage={currentProductPage}
                    totalPages={totalProductPages}
                    totalItems={filteredProducts.length}
                    perPage={productsPerPage}
                    onPageChange={setProductPageInUrl}
                  />
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      {selectedComboModal && (
        <ComboDetailModal
          combo={selectedComboModal}
          isOrderable={Boolean(selectedComboModal.is_orderable)}
          onClose={() => setSelectedComboModal(null)}
          onAddCombo={handleAddComboToCart}
        />
      )}

      {selectedProductModal && (
        <CustomizerModal
          product={selectedProductModal}
          selectedSize={modalSelectedSize}
          setSelectedSize={setModalSelectedSize}
          selectedAddons={modalSelectedAddons}
          setSelectedAddons={setModalSelectedAddons}
          onClose={() => setSelectedProductModal(null)}
          setIsCartOpen={setIsCartOpen}
        />
      )}

      {isCartOpen && <CartDrawer onClose={() => setIsCartOpen(false)} />}
    </div>
  );
}
