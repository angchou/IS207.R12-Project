import { useState, useEffect } from "react";
import { Tag } from "lucide-react";

import TopHeader from "../../components/TopHeader";
import ProductCard from "../../components/ProductCard";
import ComboCard from "../../components/ComboCard";
import CustomizerModal from "../../components/CustomizerModal";
import HeroSection from "../../components/HeroSection";
import CartDrawer from "../../components/CartDrawer";
import { useCartStore } from "../../store/useCartStore";
import { useCatalogStore } from "../../store/useCatalogStore";
import { BannerLivePreview } from "../../components/BannerPreviewModal";

function getActiveBanner() {
  try {
    const saved = localStorage.getItem("active_customer_hero_banner");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export default function CustomerHomePage() {
  const [activeBanner, setActiveBanner] = useState(getActiveBanner);

  useEffect(() => {
    const syncBanner = () => setActiveBanner(getActiveBanner());
    window.addEventListener("storage", syncBanner);
    return () => window.removeEventListener("storage", syncBanner);
  }, []);

  const [selectedCategory, setSelectedCategory] = useState(0);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const addCombo = useCartStore((state) => state.addCombo);

  const [selectedProductModal, setSelectedProductModal] = useState(null);
  const [modalSelectedSize, setModalSelectedSize] = useState(null);
  const [modalSelectedAddons, setModalSelectedAddons] = useState([]);

  const products = useCatalogStore((s) => s.products);
  const categories = useCatalogStore((s) => s.categories);
  const combos = useCatalogStore((s) => s.combos);
  const loading = useCatalogStore((s) => s.loading);
  const error = useCatalogStore((s) => s.error);
  const fetchCatalog = useCatalogStore((s) => s.fetchCatalog);

  const filteredProducts = products.filter((prod) => {
    return selectedCategory === 0 || prod.category_id === selectedCategory;
  });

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

  return (
    <div className="min-h-screen flex flex-col justify-center items-center font-sans selection:bg-[var(--border-active)] selection:text-[var(--text-inverse)]">
      {activeBanner ? (
        <BannerLivePreview banner={activeBanner} />
      ) : (
        <>
          <TopHeader />
          <HeroSection />
        </>
      )}

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 w-full">
          <div className="border-2 border-[var(--status-error)] bg-[var(--bg-badge-discount)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-[var(--status-error)]">{error}</p>
            <button
              type="button"
              onClick={() => fetchCatalog(true)}
              className="rounded-full bg-[var(--btn-primary-default)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-inverse)] cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Section Hot Combos */}
      <section
        id="hot-combos"
        className="py-12 bg-[var(--bg-subtle)] border-b border-[var(--border-divider)] w-full"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-badge-discount)] uppercase tracking-wider mb-1">
                <Tag size={14} /> Value Meal Boxes
              </div>
              <h2 className="text-3xl font-black text-[var(--text-primary)] tracking-tight uppercase">
                Hot Savings & Super Combos
              </h2>
            </div>
          </div>

          {loading && combos.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse border-2 border-[var(--border-light)] bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {combos.map((combo) => (
                <ComboCard
                  key={combo.combo_id}
                  combo={combo}
                  isOrderable={Boolean(combo.is_orderable)}
                  onAddCombo={handleAddComboToCart}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section Food Menu */}
      <section
        id="menu-section"
        className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full"
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] uppercase tracking-tight">
            Explore Our Food Menu
          </h2>
          <div className="w-16 h-1 bg-[var(--btn-primary-default)] mx-auto mt-3"></div>
        </div>

        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.category_id;
            return (
              <button
                key={cat.category_id}
                onClick={() => setSelectedCategory(cat.category_id)}
                className={`px-5 py-2.5 font-bold text-xs uppercase border-2 rounded-full transition-all cursor-pointer ${
                  isActive
                    ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)] shadow-[var(--shadow-md)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                }`}
              >
                {cat.category_name}
              </button>
            );
          })}
        </div>

        {loading && products.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-96 animate-pulse border-2 border-[var(--border-light)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.product_id}
                product={product}
                onCustomize={openCustomizer}
              />
            ))}
          </div>
        )}
      </section>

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
