import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Search,
  CheckCircle2,
  ClipboardList,
  ArrowRight,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useShipperOrderStore } from "../../store/useShipperOrderStore";
import { useAuthStore } from "../../store/useAuthStore";
import ShipperProfileBar from "../../components/shipper/ShipperProfileBar";
import ShipperOrderCard from "../../components/shipper/ShipperOrderCard";
import OrderStatusBadge from "../../components/shipper/OrderStatusBadge";
import Pagination from "../../components/common/Pagination";
import { useDebounce } from "../../hooks/useDebounce";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePage,
} from "../../hooks/useResponsivePageSize";
import { scrollToSectionTop } from "../../utils/scroll";

export default function ShipperPendingOrdersPage() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const pendingOrders = useShipperOrderStore((state) => state.pendingOrders);
  const pendingMeta = useShipperOrderStore((state) => state.pendingMeta);
  const summary = useShipperOrderStore((state) => state.summary);
  const paymentMethods = useShipperOrderStore((state) => state.paymentMethods);
  const loading = useShipperOrderStore((state) => state.loading);
  const error = useShipperOrderStore((state) => state.error);
  const submittingOrderId = useShipperOrderStore(
    (state) => state.submittingOrderId,
  );
  const acceptOrder = useShipperOrderStore((state) => state.acceptOrder);
  const { isKeyPending: isAcceptingOrder, runKey: runAcceptOrder } =
    useSubmitLock();
  const fetchPendingOrders = useShipperOrderStore(
    (state) => state.fetchPendingOrders,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [selectedPaymentId, setSelectedPaymentId] = useState(0);
  const { page, perPage, setPage } = useResponsivePage(
    PAGE_SIZE_PRESETS.SHIPPER_GRID,
  );
  const [refreshTick, setRefreshTick] = useState(0);
  const [recentlyAccepted, setRecentlyAccepted] = useState(null);
  const [actionError, setActionError] = useState(null);
  const listTopRef = useRef(null);

  const normalizedSearch = debouncedSearch.trim();

  useEffect(() => {
    fetchPendingOrders({
      page,
      per_page: perPage,
      payment_id: selectedPaymentId > 0 ? selectedPaymentId : undefined,
      search: normalizedSearch || undefined,
    }).catch(() => {});
  }, [fetchPendingOrders, page, perPage, selectedPaymentId, normalizedSearch, refreshTick]);

  const activeShipper = user || { account_id: 0, username: "shipper" };
  const totalPendingPool = summary.pending_pool ?? pendingMeta.total ?? 0;
  const totalMyOrders = summary.total_my_orders ?? 0;

  const handleSelectPayment = (paymentId) => {
    setSelectedPaymentId(paymentId);
    setPage(1);
  };

  const handleSearchChange = (nextQuery) => {
    setSearchQuery(nextQuery);
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    scrollToSectionTop(listTopRef.current);
  };

  // Accept order atomically via POST /api/delivery/orders/:id/accept
  const handleAcceptOrder = async (order) => {
    await runAcceptOrder(order.order_id, async () => {
      setActionError(null);
      const result = await acceptOrder(order.order_id);
      if (result.ok) {
        setRecentlyAccepted({
          order_id: order.order_id,
          receiver_name: order.receiver_name,
          total: Number(order.total) || 0,
          delivery_id: activeShipper.account_id,
          username: activeShipper.username,
        });
        if (pendingOrders.length <= 1 && page > 1) {
          setPage((p) => Math.max(1, p - 1));
        } else {
          setRefreshTick((t) => t + 1);
        }
      } else {
        setActionError(result.message);
      }
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans pb-12">
      {/* Shipper Profile Bar */}
      <ShipperProfileBar
        onReset={() => {
          setRecentlyAccepted(null);
          setActionError(null);
        }}
      />

      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10 pt-4 space-y-4">
        {/* Compact Page Header */}
        <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-4 shadow-[var(--shadow-sm)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-black uppercase tracking-tight">
                Pending Orders Queue
              </h1>
              <span className="px-3 py-0.5 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] text-xs font-black">
                {totalPendingPool} PENDING
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/shipper/history")}
            className="px-4 py-2 rounded-full bg-[var(--btn-secondary-default)] hover:bg-[var(--btn-secondary-hover)] text-[var(--text-inverse)] font-black text-xs uppercase tracking-wider transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <ClipboardList size={15} />
            My Accepted Orders ({totalMyOrders})
          </button>
        </div>

        {/* Error Banner */}
        {(actionError || error) && (
          <div className="bg-[var(--bg-badge-discount)] border-2 border-[var(--status-error)] p-3.5 flex items-center justify-between gap-3 text-xs font-bold text-[var(--status-error)]">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{actionError || error}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setRefreshTick((t) => t + 1);
              }}
              className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--status-error)] text-[11px] uppercase cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Feedback Banner after accepting an order */}
        {recentlyAccepted && (
          <div className="bg-[var(--bg-surface)] border-2 border-[var(--status-success)] border-l-8 p-3.5 shadow-[var(--shadow-md)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                size={22}
                className="text-[var(--status-success)] shrink-0"
              />
              <div className="text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-sm text-[var(--text-primary)] uppercase">
                    #ORD-{recentlyAccepted.order_id} Assigned to @
                    {recentlyAccepted.username} (delivery_id #
                    {recentlyAccepted.delivery_id})
                  </span>
                  <OrderStatusBadge status="ACCEPTED" size="sm" />
                </div>
                <p className="text-[var(--text-secondary)] font-medium mt-0.5">
                  receiver_name:{" "}
                  <strong>{recentlyAccepted.receiver_name}</strong> • total:{" "}
                  <strong>${recentlyAccepted.total.toFixed(2)}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  navigate(`/shipper/detail/${recentlyAccepted.order_id}`)
                }
                className="px-4 py-2 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Update Status</span>
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/shipper/history")}
                className="px-3.5 py-2 rounded-full bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-divider)] font-bold text-xs uppercase cursor-pointer"
              >
                My Queue
              </button>
            </div>
          </div>
        )}

        {/* Filter Pills (strictly from PAYMENT_METHOD table) & Search */}
        <div
          ref={listTopRef}
          className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-3.5 shadow-[var(--shadow-sm)] flex flex-col md:flex-row md:items-center justify-between gap-3 scroll-mt-24"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => handleSelectPayment(0)}
              className={`px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider border transition-all whitespace-nowrap cursor-pointer ${
                selectedPaymentId === 0
                  ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                  : "bg-[var(--bg-main)] text-[var(--text-primary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
              }`}
            >
              All Payments
            </button>
            {paymentMethods.map((pm) => {
              const isActive = selectedPaymentId === pm.payment_id;
              return (
                <button
                  key={pm.payment_id}
                  type="button"
                  onClick={() => handleSelectPayment(pm.payment_id)}
                  className={`px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider border transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                      : "bg-[var(--bg-main)] text-[var(--text-primary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                  }`}
                >
                  {pm.payment_name}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search order_id, receiver_name, full_address..."
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-[var(--bg-main)] border border-[var(--border-divider)] text-xs font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:outline-none focus:border-[var(--btn-primary-default)]"
            />
          </div>
        </div>

        {/* PENDING Orders List */}
        {loading && pendingOrders.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-10 text-center space-y-2">
            <RefreshCw
              size={24}
              className="animate-spin mx-auto text-[var(--btn-primary-default)]"
            />
            <p className="text-xs font-bold uppercase text-[var(--text-secondary)]">
              Loading live pending orders...
            </p>
          </div>
        ) : pendingOrders.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border-2 border-dashed border-[var(--border-divider)] p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[var(--bg-subtle)] text-[var(--btn-primary-default)] flex items-center justify-center mx-auto">
              <Package size={24} />
            </div>
            <h3 className="text-base font-black uppercase text-[var(--text-primary)]">
              No PENDING Orders Found
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate("/shipper/history")}
                className="px-5 py-2 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] font-black text-xs uppercase cursor-pointer"
              >
                Go to My Accepted Orders
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedPaymentId(0);
                  setPage(1);
                  setRefreshTick((t) => t + 1);
                }}
                className="px-5 py-2 rounded-full bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-divider)] font-black text-xs uppercase cursor-pointer"
              >
                Refresh Queue
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              {pendingOrders.map((order) => (
                <ShipperOrderCard
                  key={order.order_id}
                  order={order}
                  mode="pending"
                  isAccepting={
                    submittingOrderId === order.order_id ||
                    isAcceptingOrder(order.order_id)
                  }
                  onAcceptOrder={handleAcceptOrder}
                  defaultExpandedItems={false}
                />
              ))}
            </div>

            <Pagination
              currentPage={pendingMeta.current_page || page}
              totalPages={pendingMeta.last_page || 1}
              totalItems={pendingMeta.total ?? pendingOrders.length}
              perPage={pendingMeta.per_page || perPage}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
