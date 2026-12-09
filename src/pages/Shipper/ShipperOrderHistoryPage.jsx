import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Package, Bike, RefreshCw } from "lucide-react";
import { useShipperOrderStore } from "../../store/useShipperOrderStore";
import { useAuthStore } from "../../store/useAuthStore";
import ShipperProfileBar from "../../components/shipper/ShipperProfileBar";
import ShipperOrderCard from "../../components/shipper/ShipperOrderCard";
import Pagination from "../../components/common/Pagination";
import { useDebounce } from "../../hooks/useDebounce";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePage,
} from "../../hooks/useResponsivePageSize";
import { scrollToSectionTop } from "../../utils/scroll";

const STATUS_FILTER_TABS = [
  { key: "ALL", label: "All Accepted" },
  { key: "ACCEPTED", label: "ACCEPTED" },
  { key: "DELIVERING", label: "DELIVERING" },
  { key: "COMPLETED", label: "COMPLETED" },
  { key: "CANCELLED", label: "CANCELLED" },
];

export default function ShipperOrderHistoryPage() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const myAcceptedOrders = useShipperOrderStore((state) => state.myOrders);
  const myOrdersMeta = useShipperOrderStore((state) => state.myOrdersMeta);
  const summary = useShipperOrderStore((state) => state.summary);
  const loading = useShipperOrderStore((state) => state.loading);
  const fetchMyOrders = useShipperOrderStore((state) => state.fetchMyOrders);

  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const {
    page: currentPage,
    perPage,
    setPage: setCurrentPage,
  } = useResponsivePage(PAGE_SIZE_PRESETS.SHIPPER_GRID);
  const listTopRef = useRef(null);

  const normalizedSearch = debouncedSearch.trim();

  useEffect(() => {
    fetchMyOrders({
      page: currentPage,
      per_page: perPage,
      status: selectedStatus !== "ALL" ? selectedStatus : undefined,
      search: normalizedSearch || undefined,
    }).catch(() => {});
  }, [fetchMyOrders, currentPage, perPage, selectedStatus, normalizedSearch]);

  const activeShipper = user || { account_id: 0, username: "shipper" };
  const pendingPoolCount = summary.pending_pool ?? 0;

  const statusCounts = {
    ALL: summary.total_my_orders ?? 0,
    ACCEPTED: summary.accepted ?? 0,
    DELIVERING: summary.delivering ?? 0,
    COMPLETED: summary.completed ?? 0,
    CANCELLED: summary.cancelled ?? 0,
  };

  const handleSelectOrder = (order) => {
    navigate(`/shipper/detail/${order.order_id}`);
  };

  const handleFilterChange = (newStatus) => {
    setSelectedStatus(newStatus);
    setCurrentPage(1);
  };

  const handleSearchChange = (nextQuery) => {
    setSearchQuery(nextQuery);
    setCurrentPage(1);
  };

  const handlePageChange = (nextPage) => {
    setCurrentPage(nextPage);
    scrollToSectionTop(listTopRef.current);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans pb-8">
      {/* Shipper Profile Bar */}
      <ShipperProfileBar onReset={() => setCurrentPage(1)} />

      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10 pt-3 space-y-3">
        {/* Compact Header + Filter + Search in One Tight Box */}
        <div
          ref={listTopRef}
          className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-3.5 shadow-[var(--shadow-sm)] space-y-3 scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Bike size={18} className="text-[var(--btn-primary-default)]" />
              <h1 className="text-base sm:text-xl font-black uppercase tracking-tight">
                @{activeShipper.username}&apos;s Accepted Orders
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--btn-primary-default)] border border-[var(--border-divider)] text-[11px] font-black">
                delivery_id #{activeShipper.account_id} ({statusCounts.ALL})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/shipper/orders")}
                className="px-3.5 py-1.5 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] font-black text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Package size={13} />
                Pending Orders ({pendingPoolCount})
              </button>
            </div>
          </div>

          {/* Filter Pills & Search Input */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-light)]">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {STATUS_FILTER_TABS.map((tab) => {
                const isActive = selectedStatus === tab.key;
                const count = statusCounts[tab.key] ?? 0;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleFilterChange(tab.key)}
                    className={`px-3 py-1 rounded-full font-black text-[11px] uppercase tracking-wider border transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                        : "bg-[var(--bg-main)] text-[var(--text-primary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 lg:max-w-72">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search order_id, receiver_name, phone_number..."
                className="w-full pl-8 pr-3 py-1 rounded-full bg-[var(--bg-main)] border border-[var(--border-divider)] text-xs font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:outline-none focus:border-[var(--btn-primary-default)]"
              />
            </div>
          </div>

          {/* Quick Jump Order Pills */}
          {myAcceptedOrders.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
              <span className="text-[10px] font-black uppercase text-[var(--text-muted)] shrink-0">
                Quick Open:
              </span>
              {myAcceptedOrders.map((ord) => (
                <button
                  key={ord.order_id}
                  type="button"
                  onClick={() => handleSelectOrder(ord)}
                  className="px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--btn-primary-default)] hover:text-[var(--text-inverse)] border border-[var(--border-divider)] text-[11px] font-black whitespace-nowrap transition-colors cursor-pointer"
                >
                  #{ord.order_id} • {ord.current_status} ($
                  {Number(ord.total).toFixed(2)})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Accepted Orders Grid */}
        {loading && myAcceptedOrders.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-8 text-center space-y-2">
            <RefreshCw
              size={22}
              className="animate-spin mx-auto text-[var(--btn-primary-default)]"
            />
            <p className="text-xs font-bold uppercase text-[var(--text-secondary)]">
              Loading your delivery history...
            </p>
          </div>
        ) : myAcceptedOrders.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border-2 border-dashed border-[var(--border-divider)] p-8 text-center space-y-3">
            <h3 className="text-base font-black uppercase text-[var(--text-primary)]">
              No Orders Found for @{activeShipper.username} (delivery_id #
              {activeShipper.account_id})
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus("ALL");
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="px-4 py-1.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-divider)] font-black text-xs uppercase cursor-pointer"
              >
                Show All My Orders
              </button>
              <button
                type="button"
                onClick={() => navigate("/shipper/orders")}
                className="px-4 py-1.5 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] font-black text-xs uppercase cursor-pointer"
              >
                Pick Up PENDING Orders
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`grid grid-cols-1 lg:grid-cols-2 gap-3.5 transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              {myAcceptedOrders.map((order) => (
                <ShipperOrderCard
                  key={order.order_id}
                  order={order}
                  mode="history"
                  onSelectOrder={handleSelectOrder}
                  defaultExpandedItems={false}
                />
              ))}
            </div>

            <Pagination
              currentPage={myOrdersMeta.current_page || currentPage}
              totalPages={myOrdersMeta.last_page || 1}
              totalItems={myOrdersMeta.total ?? myAcceptedOrders.length}
              perPage={myOrdersMeta.per_page || perPage}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
