import { useMemo } from "react";
import {
  X,
  ShoppingBag,
  Ban,
  Utensils,
  Flame,
  Sparkles,
  Star,
  ImageOff,
} from "lucide-react";
import Dialog from "../common/Dialog";
import { formatCurrency } from "../../utils/cart";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../common/LoadingButton";

const TAG_BADGE = {
  spicy: {
    label: "SPICY",
    icon: Flame,
    className: "bg-[var(--color-danger,#d32f2f)] text-[var(--text-inverse,#ffffff)]",
  },
  veggie: {
    label: "FRESH",
    icon: Sparkles,
    className: "bg-[var(--color-success,#2e7d32)] text-[var(--text-inverse,#ffffff)]",
  },
  hot: {
    label: "HOT DEAL",
    icon: Star,
    className: "bg-[var(--btn-secondary-default)] text-[var(--text-inverse,#ffffff)]",
  },
};

export default function ComboDetailModal({
  combo,
  isOrderable = true,
  onClose,
  onAddCombo,
}) {
  const { pending: submitting, run } = useSubmitLock();

  // Group duplicate combo_details rows (same product_size_id) into quantities
  const groupedItems = useMemo(() => {
    const map = new Map();
    for (const item of combo?.items || []) {
      const key = `${item.product_size_id}`;
      const existing = map.get(key);
      if (existing) {
        existing.quantity += 1;
      } else {
        map.set(key, {
          ...item,
          quantity: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [combo]);

  const totalDishesCount = useMemo(
    () => groupedItems.reduce((sum, item) => sum + item.quantity, 0),
    [groupedItems],
  );

  const originalPrice = Number(combo?.original_price || 0);
  const salePrice = Number(combo?.price || 0);
  const savings = originalPrice > salePrice ? originalPrice - salePrice : 0;
  const reviewCount = Number(combo?.review_count || 0);
  const rating = Number(combo?.rating || 0);

  const handleAdd = async () => {
    if (!isOrderable || !onAddCombo) return;
    await run(async () => {
      await onAddCombo(combo);
      onClose();
    });
  };

  return (
    <Dialog onClose={onClose} labelledBy="combo-detail-title">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 bg-[var(--bg-dark)] p-4 text-[var(--text-inverse)]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[var(--btn-secondary-default)]">
              {combo.badge || "Value Combo"}
            </span>
            {reviewCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--text-inverse)]">
                <Star
                  size={10}
                  fill="var(--btn-secondary-default)"
                  className="text-[var(--btn-secondary-default)]"
                />
                {rating.toFixed(1)} ({reviewCount})
              </span>
            )}
          </div>
          <h2 id="combo-detail-title" className="text-lg font-black truncate">
            {combo.combo_name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close combo details"
          className="rounded-full p-2 hover:bg-[var(--btn-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer shrink-0"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 space-y-5 overflow-y-auto p-5 sm:p-6">
        {/* Combo Overview */}
        <div className="flex flex-col sm:flex-row items-start gap-4 border border-[var(--border-light)] bg-[var(--bg-main)] p-3.5">
          {combo.image ? (
            <img
              src={combo.image}
              alt={combo.combo_name}
              loading="lazy"
              decoding="async"
              className="h-24 w-full sm:w-28 shrink-0 object-cover border border-[var(--border-divider)] bg-[var(--bg-subtle)]"
            />
          ) : (
            <div className="h-24 w-full sm:w-28 shrink-0 border border-[var(--border-divider)] bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-muted)]">
              <ImageOff size={22} />
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-2">
            {combo.description && (
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {combo.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-divider)] px-2.5 py-0.5 text-[11px] font-black text-[var(--text-primary)]">
                <Utensils size={12} className="text-[var(--btn-primary-default)]" />
                {totalDishesCount} {totalDishesCount === 1 ? "item" : "items"} included
              </span>
              {savings > 0 && (
                <span className="inline-flex items-center rounded-full bg-[var(--bg-badge-discount)] border border-[var(--border-active)]/30 px-2.5 py-0.5 text-[11px] font-black text-[var(--text-badge-discount)]">
                  Save {formatCurrency(savings)}
                </span>
              )}
              {!isOrderable && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-dark)] px-2.5 py-0.5 text-[11px] font-black text-[var(--text-inverse)]">
                  <Ban size={11} /> Currently Unavailable
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Included Items List */}
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
            <Utensils size={14} className="text-[var(--btn-primary-default)]" />
            Included Items in This Combo ({groupedItems.length})
          </h3>

          {groupedItems.length > 0 ? (
            <div className="space-y-2.5">
              {groupedItems.map((item) => {
                const tagInfo =
                  TAG_BADGE[String(item.tag || "").toLowerCase()] || null;
                const TagIcon = tagInfo?.icon;
                const itemUnavailable =
                  item.status !== "AVAILABLE" ||
                  item.product_status !== "AVAILABLE";

                return (
                  <div
                    key={item.product_size_id}
                    className={`flex items-start gap-3.5 border-2 p-3 transition-colors ${
                      itemUnavailable
                        ? "border-[var(--status-error)]/40 bg-[var(--bg-badge-discount)]/40 opacity-80"
                        : "border-[var(--border-light)] bg-[var(--bg-surface)]"
                    }`}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.product_name}
                        loading="lazy"
                        decoding="async"
                        className="h-16 w-16 shrink-0 object-cover border border-[var(--border-divider)] bg-[var(--bg-subtle)]"
                      />
                    ) : (
                      <div className="h-16 w-16 shrink-0 border border-[var(--border-divider)] bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-muted)]">
                        <ImageOff size={18} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="px-2 py-0.5 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] text-[10px] font-black shrink-0">
                            x{item.quantity}
                          </span>
                          <h4 className="font-black text-sm text-[var(--text-primary)] leading-snug">
                            {item.product_name}
                          </h4>
                        </div>
                        <span className="text-xs font-black text-[var(--color-price)] shrink-0">
                          {formatCurrency(item.price)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.size_name && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-divider)] text-[10px] font-bold text-[var(--text-secondary)]">
                            Size: {item.size_name}
                          </span>
                        )}
                        {tagInfo && TagIcon && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${tagInfo.className}`}
                          >
                            <TagIcon size={9} />
                            {tagInfo.label}
                          </span>
                        )}
                        {itemUnavailable && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--status-error)] text-[var(--text-inverse)] text-[9px] font-black uppercase">
                            Unavailable
                          </span>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] text-center py-4 border border-dashed border-[var(--border-divider)]">
              No item breakdown available for this combo.
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-light)] bg-[var(--bg-main)] p-4">
        <div>
          {originalPrice > salePrice && (
            <span className="block text-xs font-medium text-[var(--text-secondary)] line-through opacity-75">
              {formatCurrency(originalPrice)}
            </span>
          )}
          <span className="text-2xl font-black text-[var(--color-price)]">
            {formatCurrency(salePrice)}
          </span>
        </div>

        {isOrderable ? (
          <LoadingButton
            type="button"
            loading={submitting}
            loadingText="Adding..."
            spinnerSize={16}
            icon={<ShoppingBag size={16} aria-hidden="true" />}
            onClick={handleAdd}
            className="flex items-center gap-2 rounded-full bg-[var(--btn-primary-default)] px-6 py-3 text-xs font-bold uppercase text-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--btn-primary-hover)] disabled:cursor-not-allowed disabled:bg-[var(--btn-primary-disabled)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer"
          >
            Add Combo to Cart
          </LoadingButton>
        ) : (
          <button
            type="button"
            disabled
            className="flex items-center gap-2 rounded-full bg-[var(--btn-primary-disabled)] px-6 py-3 text-xs font-bold uppercase text-[var(--text-inverse)] cursor-not-allowed"
          >
            <Ban size={16} aria-hidden="true" />
            Currently Unavailable
          </button>
        )}
      </div>
    </Dialog>
  );
}
