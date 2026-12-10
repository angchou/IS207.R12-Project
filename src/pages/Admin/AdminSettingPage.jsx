import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Save,
  CheckCircle2,
  Eye,
  Plus,
  Search,
  Layers,
  Utensils,
  Package,
  Sliders,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  activateAdminBannerApi,
  createAdminBannerApi,
  deleteAdminBannerApi,
  fetchAdminBannersApi,
  updateAdminBannerApi,
  uploadBannerImageApi,
} from "../../api/adminApi";
import { useAdminCatalogStore } from "../../store/useAdminCatalogStore";
import { useCatalogStore } from "../../store/useCatalogStore";
import BannerPresetCard from "../../components/admin/BannerPresetCard";
import BannerCatalogItem from "../../components/admin/BannerCatalogItem";
import BannerEditorForm from "../../components/admin/BannerEditorForm";
import BannerPreviewModal, {
  BannerLivePreview,
} from "../../components/admin/BannerPreviewModal";
import LoadingButton from "../../components/common/LoadingButton";
import LoadingState from "../../components/common/LoadingState";
import { useSubmitLock } from "../../hooks/useSubmitLock";

const DEFAULT_DRAFT = {
  banner_id: null,
  banner_title: "New Homepage Banner Campaign",
  is_active: false,
  source_type: "CUSTOM",
  product_id: null,
  product_size_id: null,
  combo_id: null,
  hero_badge: "CRAVING REAL FAST FOOD?",
  headline_main: "Hot, Sizzling",
  headline_highlight: "Juicy Burgers",
  headline_sub: "& Wings",
  description:
    "Fresh Angus beef patties smashed to perfection, crispy buttermilk fried chicken, and stone-baked pizza delivered piping hot to your doorstep.",
  primary_cta_text: "Order Online Now",
  primary_cta_link: "#menu-section",
  secondary_cta_text: "View Deals & Combos",
  secondary_cta_link: "#hot-combos",
  delivery_subtext: "25 Min Fast Delivery",
  quality_subtext: "100% Fresh Ingredients",
  featured_badge: "Featured Today",
  featured_name: "Chef Special",
  image: "",
  price: 9.99,
  original_price: 12.99,
  tag: "hot",
  status: "AVAILABLE",
  review_count: 0,
  total_rating: 0,
  top_promo_enabled: true,
  top_promo_text:
    "FREE DELIVERY ON ORDERS OVER $25.00 • EARN 10 REWARD POINTS PER $1 SPENT",
};

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (firstKey && Array.isArray(data.errors[firstKey]) && data.errors[firstKey][0]) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || fallback;
}

export default function AdminSettingPage() {
  const products = useAdminCatalogStore((s) => s.products);
  const combos = useAdminCatalogStore((s) => s.combos);
  const productCategories = useAdminCatalogStore((s) => s.productCategories);
  const catalogLoading = useAdminCatalogStore((s) => s.loading);
  const fetchAdminCatalog = useAdminCatalogStore((s) => s.fetchAdminCatalog);
  const invalidateCatalog = useCatalogStore((s) => s.invalidateCatalog);

  const [banners, setBanners] = useState([]);
  const [selectedBannerId, setSelectedBannerId] = useState(null);
  const [draft, setDraft] = useState(DEFAULT_DRAFT);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const { pending: saving, run: runSaveBanner } = useSubmitLock();
  const { pending: creatingBanner, run: runCreateBanner } = useSubmitLock();
  const { isKeyPending: isBannerBusy, runKey: runBannerAction } =
    useSubmitLock();

  const [catalogTab, setCatalogTab] = useState("ALL");
  const [selectedCategoryId, setSelectedCategoryId] = useState(0);
  const [catalogSearch, setCatalogSearch] = useState("");

  const [toastMessage, setToastMessage] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const triggerToast = useCallback((text, type = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAdminBannersApi()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setBanners(list);
        if (list.length > 0) {
          const active = list.find((b) => b.is_active) || list[0];
          setSelectedBannerId(active.banner_id);
          setDraft({ ...active });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        triggerToast(
          extractApiError(err, "Unable to load banner campaigns from server."),
          "error",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    fetchAdminCatalog().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [fetchAdminCatalog, triggerToast]);

  const categoriesWithAll = useMemo(
    () => [
      { category_id: 0, category_name: "All Menu" },
      ...productCategories.filter((c) => c.category_id !== 0),
    ],
    [productCategories],
  );

  const handleSelectBanner = (banner) => {
    setSelectedBannerId(banner.banner_id);
    setDraft({ ...banner });
  };

  const handleDraftChange = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyProductToBanner = (product, sizeObj = null) => {
    const chosenSize = sizeObj || product.sizes?.[0] || {
      product_size_id: null,
      size_name: "Standard",
      price: 9.99,
    };
    const basePrice = Number(chosenSize.price) || 9.99;

    setDraft((prev) => ({
      ...prev,
      source_type: "PRODUCT",
      product_id: product.product_id,
      product_size_id: chosenSize.product_size_id,
      combo_id: null,
      featured_badge: `SIZE: ${(chosenSize.size_name || "STANDARD").toUpperCase()}`,
      featured_name: product.product_name,
      description: product.description || prev.description,
      image: product.image || prev.image,
      price: basePrice,
      original_price: Number((basePrice * 1.35).toFixed(2)),
      tag: product.tag || "hot",
      status: product.status === "UNAVAILABLE" ? "SOLD_OUT" : "AVAILABLE",
      review_count: Number(product.review_count) || 0,
      total_rating: Number(product.total_rating) || 0,
    }));

    triggerToast(
      `Loaded "${product.product_name}" (${chosenSize.size_name}) into the banner editor.`,
    );
  };

  const handleApplyComboToBanner = (combo) => {
    setDraft((prev) => ({
      ...prev,
      source_type: "COMBO",
      product_id: null,
      product_size_id: null,
      combo_id: combo.combo_id,
      featured_badge: combo.badge || "HOT COMBO",
      featured_name: combo.combo_name,
      description: combo.description || prev.description,
      image: combo.image || prev.image,
      price: Number(combo.price),
      original_price: Number(combo.original_price),
      tag: combo.tag || "hot",
      status: combo.status === "UNAVAILABLE" ? "SOLD_OUT" : "AVAILABLE",
      review_count: Number(combo.review_count) || 0,
      total_rating: Number(combo.total_rating) || 0,
    }));

    triggerToast(`Loaded "${combo.combo_name}" into the banner editor.`);
  };

  const handleProductSizeChange = (productSizeId) => {
    const linkedProduct = products.find(
      (p) => p.product_id === Number(draft.product_id),
    );
    const sizeObj = linkedProduct?.sizes?.find(
      (s) => s.product_size_id === Number(productSizeId),
    );
    if (!sizeObj) return;

    const newPrice = Number(sizeObj.price);
    setDraft((prev) => ({
      ...prev,
      product_size_id: sizeObj.product_size_id,
      price: newPrice,
      original_price: Number((newPrice * 1.3).toFixed(2)),
      featured_badge: `SIZE: ${sizeObj.size_name.toUpperCase()}`,
    }));
  };

  // Upload real banner image file to Laravel storage (/api/admin/banners/upload-image)
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingImage(true);
    try {
      const res = await uploadBannerImageApi(file);
      const uploadedUrl = res?.data?.url;
      if (uploadedUrl) {
        handleDraftChange("image", uploadedUrl);
        triggerToast("Banner image uploaded and stored on server!");
      }
    } catch (err) {
      triggerToast(
        extractApiError(
          err,
          "Unable to upload banner image (JPG, PNG, WEBP up to 4MB).",
        ),
        "error",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const buildPayload = (sourceDraft, setAsActive) => ({
    banner_title: sourceDraft.banner_title,
    is_active: setAsActive ? true : Boolean(sourceDraft.is_active),
    source_type: sourceDraft.source_type || "CUSTOM",
    product_id:
      sourceDraft.source_type === "PRODUCT" ? sourceDraft.product_id : null,
    product_size_id:
      sourceDraft.source_type === "PRODUCT" ? sourceDraft.product_size_id : null,
    combo_id: sourceDraft.source_type === "COMBO" ? sourceDraft.combo_id : null,
    hero_badge: sourceDraft.hero_badge || "",
    headline_main: sourceDraft.headline_main || "",
    headline_highlight: sourceDraft.headline_highlight || "",
    headline_sub: sourceDraft.headline_sub || "",
    description: (sourceDraft.description || "").slice(0, 255),
    primary_cta_text: sourceDraft.primary_cta_text || "Order Online Now",
    primary_cta_link: sourceDraft.primary_cta_link || "#menu-section",
    secondary_cta_text: sourceDraft.secondary_cta_text || "View Deals & Combos",
    secondary_cta_link: sourceDraft.secondary_cta_link || "#hot-combos",
    delivery_subtext: sourceDraft.delivery_subtext || "25 Min Fast Delivery",
    quality_subtext: sourceDraft.quality_subtext || "100% Fresh Ingredients",
    featured_badge: sourceDraft.featured_badge || "Featured Today",
    featured_name: sourceDraft.featured_name || "",
    image: sourceDraft.image || "",
    price: Number(sourceDraft.price) || 0,
    original_price: Number(sourceDraft.original_price) || 0,
    tag: sourceDraft.tag || "hot",
    status: sourceDraft.status || "AVAILABLE",
    review_count: Number(sourceDraft.review_count) || 0,
    total_rating: Number(sourceDraft.total_rating) || 0,
    top_promo_enabled: Boolean(sourceDraft.top_promo_enabled),
    top_promo_text: sourceDraft.top_promo_text || "",
  });

  const handleSaveBanner = async (setAsActive = false) => {
    if (!draft.banner_id) return;
    await runSaveBanner(async () => {
      try {
        const payload = buildPayload(draft, setAsActive);
        const res = await updateAdminBannerApi(draft.banner_id, payload);
        const saved = res?.data;
        if (saved) {
          setBanners((prev) =>
            prev.map((item) => {
              if (item.banner_id === saved.banner_id) return saved;
              return saved.is_active ? { ...item, is_active: false } : item;
            }),
          );
          setDraft({ ...saved });
          invalidateCatalog();
        }
        triggerToast(
          res?.message ||
            (setAsActive
              ? `Saved and published "${draft.banner_title}" to the Customer Homepage!`
              : `Saved changes to "${draft.banner_title}".`),
        );
      } catch (err) {
        triggerToast(
          extractApiError(err, "Unable to save banner campaign."),
          "error",
        );
      }
    });
  };

  const handleActivateBannerId = async (bannerId) => {
    await runBannerAction(`activate:${bannerId}`, async () => {
      try {
        const res = await activateAdminBannerApi(bannerId);
        const activated = res?.data;
        if (activated) {
          setBanners((prev) =>
            prev.map((b) =>
              b.banner_id === activated.banner_id
                ? activated
                : { ...b, is_active: false },
            ),
          );
          setSelectedBannerId(activated.banner_id);
          setDraft({ ...activated });
          invalidateCatalog();
        }
        triggerToast(res?.message || "Banner is now live on the Homepage!");
      } catch (err) {
        triggerToast(
          extractApiError(err, "Unable to activate banner."),
          "error",
        );
      }
    });
  };

  const handleAddNewBanner = async () => {
    await runCreateBanner(async () => {
      const base = banners[0] || DEFAULT_DRAFT;
      const nextNum = banners.length + 1;
      try {
        const res = await createAdminBannerApi(
          buildPayload(
            {
              ...base,
              banner_title: `New Banner Campaign #${nextNum}`,
              is_active: false,
            },
            false,
          ),
        );
        const created = res?.data;
        if (created) {
          setBanners((prev) => [...prev, created]);
          setSelectedBannerId(created.banner_id);
          setDraft({ ...created });
        }
        triggerToast(res?.message || `Created "New Banner Campaign #${nextNum}".`);
      } catch (err) {
        triggerToast(
          extractApiError(err, "Unable to create banner campaign."),
          "error",
        );
      }
    });
  };

  const handleDeleteBanner = async (bannerId) => {
    if (banners.length <= 1) {
      triggerToast("At least one banner campaign must remain.", "error");
      return;
    }

    await runBannerAction(`delete:${bannerId}`, async () => {
      try {
        const res = await deleteAdminBannerApi(bannerId);
        const activeId = res?.data?.active_banner_id;
        const remaining = banners
          .filter((b) => b.banner_id !== bannerId)
          .map((b) =>
            activeId ? { ...b, is_active: b.banner_id === activeId } : b,
          );
        setBanners(remaining);
        if (selectedBannerId === bannerId && remaining.length > 0) {
          const nextSelected =
            remaining.find((b) => b.is_active) || remaining[0];
          setSelectedBannerId(nextSelected.banner_id);
          setDraft({ ...nextSelected });
        }
        invalidateCatalog();
        triggerToast(res?.message || "Banner campaign deleted.");
      } catch (err) {
        triggerToast(
          extractApiError(err, "Unable to delete banner campaign."),
          "error",
        );
      }
    });
  };

  const filteredCombos = useMemo(() => {
    if (catalogTab === "PRODUCT") return [];
    const q = catalogSearch.trim().toLowerCase();
    return combos.filter(
      (c) =>
        !q ||
        (c.combo_name || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.badge || "").toLowerCase().includes(q),
    );
  }, [combos, catalogTab, catalogSearch]);

  const filteredProducts = useMemo(() => {
    if (catalogTab === "COMBO") return [];
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategoryId === 0 || p.category_id === selectedCategoryId;
      const matchQuery =
        !q ||
        (p.product_name || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, catalogTab, selectedCategoryId, catalogSearch]);

  const linkedProductObj = useMemo(
    () =>
      products.find((p) => p.product_id === Number(draft.product_id)) || null,
    [products, draft.product_id],
  );

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[var(--bg-main)] text-[var(--text-primary)] selection:bg-[var(--border-active)] selection:text-[var(--text-inverse)] pt-[72px]">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 shadow-[var(--shadow-lg)] border-2 border-[var(--border-light)] bg-[var(--bg-dark)] text-[var(--text-inverse)]">
          {toastMessage.type === "error" ? (
            <AlertCircle
              size={20}
              className="text-[var(--status-error)] shrink-0"
            />
          ) : (
            <CheckCircle2
              size={20}
              className="text-[var(--btn-secondary-default)] shrink-0"
            />
          )}
          <span className="text-sm font-bold">{toastMessage.text}</span>
        </div>
      )}

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-8 w-full space-y-10">
        {/* 1. TIÊU ĐỀ TRANG & NÚT HÀNH ĐỘNG CHÍNH */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b-2 border-[var(--border-divider)] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-black text-[var(--btn-primary-default)] uppercase tracking-wider mb-2 bg-[var(--bg-badge-discount)] px-3.5 py-1 rounded-full border border-[var(--border-active)]/20">
              <Sliders size={14} /> Homepage Banner Studio
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] uppercase tracking-tight">
              Customer Homepage Banner Settings
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] font-medium mt-1">
              Customize the Hero Banner content, Top Promotional Bar, upload &
              store banner images, and feature menu items or combo deals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--btn-secondary-default)] hover:bg-[var(--btn-secondary-hover)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-all cursor-pointer"
            >
              <Eye size={16} /> Fullscreen Preview
            </button>

            <LoadingButton
              type="button"
              loading={saving}
              loadingText="Saving..."
              disabled={uploadingImage}
              spinnerSize={16}
              icon={<Save size={16} />}
              onClick={() => handleSaveBanner(true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] text-[var(--text-inverse)] shadow-[var(--shadow-md)] transition-all cursor-pointer disabled:opacity-60"
            >
              Save & Apply to Homepage
            </LoadingButton>
          </div>
        </div>

        {/* 2. DANH SÁCH CÁC CHIẾN DỊCH BANNER ĐÃ LƯU */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black uppercase tracking-tight text-[var(--text-primary)] flex items-center gap-2">
              <Layers
                size={20}
                className="text-[var(--btn-primary-default)]"
              />
              Banner Campaigns ({banners.length})
            </h2>
            <LoadingButton
              type="button"
              loading={creatingBanner}
              loadingText="Creating..."
              icon={<Plus size={15} />}
              onClick={handleAddNewBanner}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase bg-[var(--bg-surface)] text-[var(--btn-primary-default)] border-2 border-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-default)] hover:text-[var(--text-inverse)] transition-all cursor-pointer"
            >
              New Campaign
            </LoadingButton>
          </div>

          {loading && banners.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] p-8 text-center">
              <RefreshCw
                size={22}
                className="animate-spin mx-auto text-[var(--btn-primary-default)] mb-2"
              />
              <p className="text-xs font-bold uppercase text-[var(--text-muted)]">
                Loading banner campaigns...
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {banners.map((item) => (
                <BannerPresetCard
                  key={item.banner_id}
                  banner={item}
                  isSelected={item.banner_id === selectedBannerId}
                  activating={isBannerBusy(`activate:${item.banner_id}`)}
                  deleting={isBannerBusy(`delete:${item.banner_id}`)}
                  onSelect={handleSelectBanner}
                  onActivate={handleActivateBannerId}
                  onDelete={handleDeleteBanner}
                />
              ))}
            </div>
          )}
        </div>

        {/* 3. KHUNG XEM TRƯỚC TRỰC TIẾP BANNER TRANG CHỦ */}
        <div className="border-2 border-[var(--border-divider)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)] overflow-hidden">
          <div className="px-6 py-3.5 bg-[var(--bg-dark)] text-[var(--text-inverse)] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-[var(--btn-primary-default)] inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-[var(--btn-secondary-default)] inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-[var(--btn-accent-default)] inline-block"></span>
              <span className="text-xs font-bold uppercase tracking-wider ml-2 text-[var(--bg-hero)]">
                Live Preview — {draft.banner_title}
              </span>
            </div>
            <span className="px-3 py-1 rounded-full bg-[var(--bg-surface)]/10 text-[var(--bg-hero)] text-xs font-semibold">
              {draft.is_active ? "Currently Live" : "Editing Draft"}
            </span>
          </div>

          <BannerLivePreview banner={draft} />
        </div>

        {/* 4. KHU VỰC CHỈNH SỬA NỘI DUNG (TRÁI) & CHỌN MÓN / COMBO (PHẢI) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <BannerEditorForm
            draft={draft}
            linkedProduct={linkedProductObj}
            uploadingImage={uploadingImage}
            saving={saving}
            onChange={handleDraftChange}
            onSizeChange={handleProductSizeChange}
            onImageUpload={handleImageUpload}
            onSave={handleSaveBanner}
          />

          <div className="lg:col-span-5 bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-md)] p-6 space-y-5">
            <div>
              <h3 className="text-xl font-black uppercase text-[var(--text-primary)]">
                2. Feature Item from Menu
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Pick any combo deal or menu item size to automatically populate
                its photo, name, description, and pricing on the banner.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {[
                { id: "ALL", label: "All Items", icon: <Layers size={14} /> },
                {
                  id: "COMBO",
                  label: `Combos (${combos.length})`,
                  icon: <Package size={14} />,
                },
                {
                  id: "PRODUCT",
                  label: `Menu (${products.length})`,
                  icon: <Utensils size={14} />,
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCatalogTab(t.id)}
                  className={`flex-1 py-2 px-3 rounded-full text-xs font-bold uppercase flex items-center justify-center gap-1.5 border-2 transition-all cursor-pointer ${
                    catalogTab === t.id
                      ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                      : "bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                  }`}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            {catalogTab !== "COMBO" && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {categoriesWithAll.map((cat) => (
                  <button
                    key={cat.category_id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.category_id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                      selectedCategoryId === cat.category_id
                        ? "bg-[var(--btn-secondary-default)] text-[var(--text-inverse)] border-[var(--btn-secondary-default)]"
                        : "bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-light)] hover:border-[var(--btn-secondary-default)]"
                    }`}
                  >
                    {cat.category_name}
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search dishes, combos, or deals..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-[var(--border-divider)] bg-[var(--bg-main)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--btn-primary-default)]"
              />
            </div>

            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {filteredCombos.map((combo) => (
                <BannerCatalogItem
                  key={`combo-${combo.combo_id}`}
                  item={combo}
                  type="combo"
                  isSelected={
                    draft.source_type === "COMBO" &&
                    Number(draft.combo_id) === combo.combo_id
                  }
                  onSelectCombo={handleApplyComboToBanner}
                />
              ))}

              {filteredProducts.map((product) => (
                <BannerCatalogItem
                  key={`prod-${product.product_id}`}
                  item={product}
                  type="product"
                  isSelected={
                    draft.source_type === "PRODUCT" &&
                    Number(draft.product_id) === product.product_id
                  }
                  onSelectProductSize={handleApplyProductToBanner}
                />
              ))}

              {catalogLoading &&
              products.length === 0 &&
              combos.length === 0 ? (
                <LoadingState message="Loading menu items & combos..." size={20} />
              ) : (
                filteredCombos.length === 0 &&
                filteredProducts.length === 0 && (
                  <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                    No menu items or combos match your search.
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {showPreviewModal && (
        <BannerPreviewModal
          banner={draft}
          onClose={() => setShowPreviewModal(false)}
        />
      )}
    </div>
  );
}
