import { Sparkles } from "lucide-react";
import { useCatalogStore } from "../../store/useCatalogStore";

const DEFAULT_PROMO_TEXT =
  "FREE DELIVERY ON ORDERS OVER $25.00 • EARN 10 REWARD POINTS PER $1 SPENT";

// Thanh thông báo khuyến mãi đầu trang (dùng chung cho CustomerHomePage & Admin Preview)
export default function TopHeader({ promoText, enabled }) {
  const storeBanner = useCatalogStore((s) => s.activeBanner);

  const isVisible =
    enabled !== undefined
      ? enabled
      : storeBanner?.top_promo_enabled !== undefined
        ? storeBanner.top_promo_enabled
        : true;

  if (!isVisible) return null;

  const displayPromoText =
    promoText || storeBanner?.top_promo_text || DEFAULT_PROMO_TEXT;

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--bg-dark)] text-[var(--text-inverse)] shadow-[var(--shadow-md)]">
      <div className="bg-[var(--btn-primary-hover)] py-1.5 px-4 text-center text-xs font-semibold tracking-wider text-[var(--bg-hero)] flex items-center justify-center gap-2">
        <Sparkles
          size={14}
          className="animate-pulse text-[var(--btn-secondary-default)] shrink-0"
        />
        <span>{displayPromoText}</span>
      </div>
    </header>
  );
}
