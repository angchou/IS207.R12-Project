import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  DollarSign,
  ShoppingBag,
  Users,
  Star,
  Flame,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import {
  fetchAdminDashboardApi,
  fetchAdminOrdersApi,
} from "../../api/adminApi";
import AdminKpiCard from "../../components/admin/AdminKpiCard";
import AdminRevenueChart from "../../components/admin/AdminRevenueChart";
import AdminRecentOrdersTable from "../../components/admin/AdminRecentOrdersTable";
import LoadingState from "../../components/common/LoadingState";
import { useDebounce } from "../../hooks/useDebounce";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePage,
} from "../../hooks/useResponsivePageSize";

const EMPTY_DASHBOARD = {
  timeframe: "today",
  label: "Today",
  kpi: {
    revenue: 0,
    revenue_formatted: "$0.00",
    revenue_trend: "0%",
    orders_count: 0,
    orders_trend: "0%",
    active_orders_count: 0,
    customers_count: 0,
    customers_trend: "+0 new",
    avg_rating_formatted: "0.00 / 5.0",
    rating_subtext: "From 0 rated orders",
  },
  daily: [],
  payment_breakdown: [],
  top_menu_items: [],
  status_summary: {
    Completed: 0,
    Delivering: 0,
    Preparing: 0,
    Pending: 0,
    Canceled: 0,
  },
};

export default function AdminHomePage() {
  const [timeframe, setTimeframe] = useState("today");
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [orders, setOrders] = useState([]);
  const [ordersMeta, setOrdersMeta] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    last_page: 1,
  });
  const {
    page: ordersPage,
    perPage: ordersPerPage,
    setPage: setOrdersPage,
  } = useResponsivePage(PAGE_SIZE_PRESETS.ADMIN_TABLE);
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const debouncedOrderSearch = useDebounce(orderSearchQuery, 300);
  const [ordersRefreshTick, setOrdersRefreshTick] = useState(0);
  const [loadedOrdersKey, setLoadedOrdersKey] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const normalizedOrderSearch = debouncedOrderSearch.trim();
  const ordersQueryKey = `${ordersPage}|${ordersPerPage}|${orderStatusFilter}|${normalizedOrderSearch}|${ordersRefreshTick}`;
  const ordersLoading = loadedOrdersKey !== ordersQueryKey;

  const handleRefresh = useCallback(
    async (tf = timeframe) => {
      setLoading(true);
      setError(null);
      setOrdersRefreshTick((tick) => tick + 1);
      try {
        const dashRes = await fetchAdminDashboardApi(tf);
        if (dashRes?.data) setDashboard(dashRes.data);
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            "Unable to load dashboard analytics from server.",
        );
      } finally {
        setLoading(false);
      }
    },
    [timeframe],
  );

  useEffect(() => {
    let cancelled = false;
    fetchAdminDashboardApi(timeframe)
      .then((dashRes) => {
        if (cancelled) return;
        if (dashRes?.data) setDashboard(dashRes.data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err?.response?.data?.message ||
            "Unable to load dashboard analytics from server.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [timeframe]);

  useEffect(() => {
    let cancelled = false;
    fetchAdminOrdersApi({
      page: ordersPage,
      per_page: ordersPerPage,
      status: orderStatusFilter !== "All" ? orderStatusFilter : undefined,
      search: normalizedOrderSearch || undefined,
    })
      .then((ordersRes) => {
        if (cancelled) return;
        if (Array.isArray(ordersRes?.data)) setOrders(ordersRes.data);
        if (ordersRes?.meta) setOrdersMeta(ordersRes.meta);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadedOrdersKey(ordersQueryKey);
      });

    return () => {
      cancelled = true;
    };
  }, [
    ordersPage,
    ordersPerPage,
    orderStatusFilter,
    normalizedOrderSearch,
    ordersRefreshTick,
    ordersQueryKey,
  ]);

  const handleOrderStatusChange = (nextStatus) => {
    setOrderStatusFilter(nextStatus);
    setOrdersPage(1);
  };

  const handleOrderSearchChange = (nextSearch) => {
    setOrderSearchQuery(nextSearch);
    setOrdersPage(1);
  };

  const handleOrdersPageChange = (nextPage) => {
    setOrdersPage(nextPage);
  };

  const kpi = dashboard.kpi || EMPTY_DASHBOARD.kpi;
  const statusSummary = dashboard.status_summary || EMPTY_DASHBOARD.status_summary;
  const topMenuItems = dashboard.top_menu_items || [];
  const paymentBreakdown = dashboard.payment_breakdown || [];
  const dailyData = dashboard.daily || [];

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[var(--bg-main)] text-[var(--text-primary)] selection:bg-[var(--border-active)] selection:text-[var(--text-inverse)] pt-[72px]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-8 w-full space-y-8">
        {/* ================= 1. TIÊU ĐỀ DASHBOARD & BỘ CHỌN THỜI GIAN ================= */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b-2 border-[var(--border-divider)] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-black text-[var(--btn-primary-default)] uppercase tracking-wider mb-2 bg-[var(--bg-badge-discount)] px-3.5 py-1 rounded-full border border-[var(--border-active)]/20">
              <LayoutDashboard size={14} /> Store Control Center
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] uppercase tracking-tight">
              Admin Dashboard Overview
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] font-medium mt-1">
              Track daily store revenue, live order fulfillment, customer
              satisfaction, and navigate management modules.
            </p>
          </div>

          {/* Nút chuyển đổi khung thời gian báo cáo (bo 50%) */}
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: "today", label: "Today" },
              { id: "week", label: "7 Days" },
              { id: "month", label: "30 Days" },
            ].map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`px-5 py-2 rounded-full text-xs font-black uppercase tracking-wider border-2 transition-all cursor-pointer ${
                  timeframe === tf.id
                    ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)] shadow-[var(--shadow-sm)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                }`}
              >
                {tf.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleRefresh(timeframe)}
              disabled={loading}
              title="Refresh Dashboard"
              className="p-2 rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] border-2 border-[var(--border-divider)] hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-[var(--bg-badge-discount)] border-2 border-[var(--status-error)] p-4 flex items-center justify-between gap-3 text-xs font-bold text-[var(--status-error)]">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => handleRefresh(timeframe)}
              className="px-4 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--status-error)] uppercase cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* ================= 2. CÁC THẺ KPI CHÍNH ================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <AdminKpiCard
            title={`Gross Revenue (${dashboard.label})`}
            value={kpi.revenue_formatted}
            trend={kpi.revenue_trend}
            subtext="vs previous period"
            icon={<DollarSign size={22} />}
            accentColor="var(--btn-primary-default)"
          />
          <AdminKpiCard
            title={`Total Orders (${dashboard.label})`}
            value={String(kpi.orders_count ?? 0)}
            trend={kpi.orders_trend}
            subtext={`${statusSummary.Preparing + statusSummary.Delivering} active now`}
            icon={<ShoppingBag size={22} />}
            accentColor="var(--btn-secondary-default)"
          />
          <AdminKpiCard
            title="Active Customers"
            value={String(kpi.customers_count ?? 0)}
            trend={kpi.customers_trend}
            subtext="Loyalty members"
            icon={<Users size={22} />}
            accentColor="var(--status-info)"
          />
          <AdminKpiCard
            title="Store Rating"
            value={kpi.avg_rating_formatted}
            trend="Top Rated"
            subtext={kpi.rating_subtext}
            icon={<Star size={22} />}
            accentColor="var(--status-success)"
          />
        </div>

        {/* ================= 3. BIỂU ĐỒ DOANH THU & MÓN BÁN CHẠY ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Cột trái (8 cột): Biểu đồ doanh thu & thanh toán */}
          <div className="lg:col-span-8">
            <AdminRevenueChart
              dailyData={dailyData}
              paymentBreakdown={paymentBreakdown}
              timeframeLabel={dashboard.label}
            />
          </div>

          {/* Cột phải (4 cột): Món bán chạy & tóm tắt trạng thái đơn */}
          <div className="lg:col-span-4 space-y-6">
            {/* Danh sách món ăn / combo nổi bật */}
            <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-light)] pb-3">
                <h2 className="text-base font-black uppercase text-[var(--text-primary)] flex items-center gap-2">
                  <Flame
                    size={18}
                    className="text-[var(--btn-primary-default)]"
                  />
                  Top Selling Items
                </h2>
                <Link
                  to="/admin/product"
                  className="text-xs font-bold uppercase text-[var(--btn-primary-default)] hover:underline"
                >
                  Manage
                </Link>
              </div>

              <div className="space-y-3">
                {loading && topMenuItems.length === 0 ? (
                  <LoadingState message="Loading top items..." size={20} />
                ) : topMenuItems.length > 0 ? (
                  topMenuItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-2.5 bg-[var(--bg-main)] border border-[var(--border-light)]"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-12 h-12 object-cover border border-[var(--border-divider)] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-0.5 font-bold text-[var(--text-secondary)]">
                            <Star
                              size={11}
                              className="text-[var(--color-rating-star)] fill-[var(--color-rating-star)]"
                            />
                            {Number(item.rating || 0).toFixed(1)}
                          </span>
                          <span>({item.reviews || 0} reviews)</span>
                        </div>
                      </div>
                      <span className="text-sm font-black text-[var(--color-price)] shrink-0">
                        ${Number(item.price || 0).toFixed(2)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[var(--text-muted)] text-center py-4">
                    No menu items available yet.
                  </p>
                )}
              </div>
            </div>

            {/* Tóm tắt trạng thái xử lý đơn hàng hiện tại */}
            <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] p-5 space-y-3">
              <h3 className="text-sm font-black uppercase text-[var(--text-primary)] border-b border-[var(--border-light)] pb-2.5">
                Live Order Queue
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-light)]">
                  <span className="text-[var(--text-muted)] font-bold block">
                    Pending / Kitchen
                  </span>
                  <span className="text-lg font-black text-[var(--status-warning)]">
                    {(statusSummary.Pending || 0) +
                      (statusSummary.Preparing || 0)}
                  </span>
                </div>
                <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-light)]">
                  <span className="text-[var(--text-muted)] font-bold block">
                    Out for Delivery
                  </span>
                  <span className="text-lg font-black text-[var(--status-info)]">
                    {statusSummary.Delivering || 0}
                  </span>
                </div>
                <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-light)]">
                  <span className="text-[var(--text-muted)] font-bold block">
                    Completed
                  </span>
                  <span className="text-lg font-black text-[var(--status-success)]">
                    {statusSummary.Completed || 0}
                  </span>
                </div>
                <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-light)]">
                  <span className="text-[var(--text-muted)] font-bold block">
                    Canceled
                  </span>
                  <span className="text-lg font-black text-[var(--status-error)]">
                    {statusSummary.Canceled || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= 4. BẢNG ĐƠN HÀNG GẦN ĐÂY ================= */}
        <AdminRecentOrdersTable
          orders={orders}
          loading={ordersLoading}
          statusFilter={orderStatusFilter}
          onStatusFilterChange={handleOrderStatusChange}
          searchQuery={orderSearchQuery}
          onSearchQueryChange={handleOrderSearchChange}
          paginationMeta={ordersMeta}
          onPageChange={handleOrdersPageChange}
        />
      </div>
    </div>
  );
}
