import { memo } from "react";
import { Plus, Ban, Eye } from "lucide-react";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../common/LoadingButton";

// isOrderable = false khi combo có món đang ngừng bán (Unavailable): vẫn hiện nhưng không đặt được
function ComboCard({ combo, onAddCombo, onViewDetails, isOrderable = true }) {
  const { pending: adding, run } = useSubmitLock();
  return (
    <div className="bg-[var(--bg-surface,#ffffff)] border-2 border-[var(--border-light)] hover:border-[var(--btn-primary-default)] transition-all flex flex-col justify-between shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]">
      <div>
        <div className="relative h-48 overflow-hidden bg-[var(--bg-subtle)]">
          <img
            src={combo.image}
            alt={combo.combo_name}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover transition-transform duration-300 ${
              isOrderable ? "hover:scale-105" : "grayscale opacity-60"
            }`}
          />
          {!isOrderable && (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-overlay)]/40">
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--bg-dark)] text-[var(--text-inverse)] text-xs font-black uppercase tracking-wider shadow-[var(--shadow-md)]">
                <Ban size={14} /> Currently Unavailable
              </span>
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-2">
            <span className="bg-[var(--btn-primary-default)] text-[var(--text-inverse,#ffffff)] text-[11px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-[var(--shadow-sm)]">
              {combo.badge}
            </span>
          </div>
        </div>

        <div className="p-5">
          <h3 className="font-black text-lg text-[var(--text-primary)] leading-snug mb-2">
            {combo.combo_name}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mb-4 line-clamp-2">
            {combo.description}
          </p>
        </div>
      </div>

      <div className="p-5 pt-4 border-t border-[var(--border-light)] mt-auto flex items-center justify-between gap-2 flex-wrap">
        <div>
          <span className="text-xs text-[var(--text-secondary)] opacity-75 line-through block font-medium">
            ${Number(combo.original_price || 0).toFixed(2)}
          </span>
          <span className="text-2xl font-black text-[var(--btn-primary-default)]">
            ${Number(combo.price || 0).toFixed(2)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(combo)}
              aria-label={`View items included in ${combo.combo_name}`}
              className="bg-[var(--bg-main)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-divider)] hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] px-3.5 py-2.5 font-bold text-xs uppercase transition flex items-center gap-1.5 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
            >
              <Eye size={15} /> Details
            </button>
          )}

          <div className="group">
            {isOrderable ? (
              <LoadingButton
                type="button"
                loading={adding}
                loadingText="Adding..."
                spinnerSize={16}
                icon={<Plus size={16} />}
                onClick={() => run(() => onAddCombo(combo))}
                className="bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] text-[var(--text-inverse,#ffffff)] px-4 py-2.5 font-bold text-xs uppercase transition flex items-center gap-1.5 shadow-[var(--shadow-sm)] rounded-full cursor-pointer group-hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
              >
                Add Combo
              </LoadingButton>
            ) : (
              <button
                type="button"
                disabled
                className="bg-[var(--btn-primary-disabled)] text-[var(--text-inverse,#ffffff)] px-4 py-2.5 font-bold text-xs uppercase flex items-center gap-1.5 rounded-full cursor-not-allowed"
              >
                <Ban size={16} /> Unavailable
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(ComboCard);
