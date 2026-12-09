import { Bike, RefreshCw } from "lucide-react";
import { useShipperOrderStore } from "../../store/useShipperOrderStore";
import { useAuthStore } from "../../store/useAuthStore";

export default function ShipperProfileBar({ onReset }) {
  const user = useAuthStore((state) => state.user);
  const summary = useShipperOrderStore((state) => state.summary);
  const loading = useShipperOrderStore((state) => state.loading);
  const refreshOrders = useShipperOrderStore((state) => state.refreshOrders);

  const activeShipper = user || {
    account_id: 0,
    username: "shipper",
    email: "",
    point: 0,
  };

  const handleRefresh = async () => {
    await refreshOrders();
    if (onReset) onReset();
  };

  return (
    <div className="bg-[var(--bg-dark)] text-[var(--text-inverse)] border-b-2 border-[var(--btn-primary-default)]">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-2">
        {/* Logged-in Shipper Identity (ACCOUNT table: account_id, username, email, point) */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] flex items-center justify-center font-black text-xs shrink-0">
            <Bike size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-xs sm:text-sm uppercase tracking-tight truncate">
                @{activeShipper.username}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--btn-secondary-default)] text-[var(--text-inverse)] text-[10px] font-black">
                account_id #{activeShipper.account_id}
              </span>
              <span className="hidden sm:inline text-[11px] text-[var(--border-light)] font-semibold">
                • {activeShipper.email} • {Number(activeShipper.point) || 0} PTS
              </span>
            </div>
          </div>
        </div>

        {/* Personal Shift Summary & Live Refresh Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-[11px] font-black">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)]/10 text-[var(--border-light)]">
              Pending: {summary.pending_pool ?? 0}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--btn-secondary-default)]/20 text-[var(--btn-secondary-default)] border border-[var(--btn-secondary-default)]/40">
              Active: {summary.active ?? 0}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--status-success)]/20 text-[#81c784] border border-[var(--status-success)]/40">
              Completed: {summary.completed ?? 0}
            </span>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRefresh}
            className="p-1.5 px-2.5 rounded-full bg-[var(--bg-surface)]/10 hover:bg-[var(--bg-surface)]/25 text-[var(--text-inverse)] text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
            title="Refresh Live Orders"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>
    </div>
  );
}
