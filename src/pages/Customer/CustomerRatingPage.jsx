import { useEffect, useRef, useState } from "react";
import { Star, CheckCircle2, Utensils, Clock, Lock, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../store/useAuthStore";
import { useOrderStore } from "../../store/useOrderStore";
import { formatOrderDate } from "../../utils/orderHistory";
import Pagination from "../../components/common/Pagination";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePage,
} from "../../hooks/useResponsivePageSize";
import { scrollToSectionTop } from "../../utils/scroll";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../../components/common/LoadingButton";

const RATING_FILTER_TABS = [
  { key: "ALL", label: "All Completed" },
  { key: "UNRATED", label: "Not Rated Yet" },
  { key: "RATED", label: "Rated" },
];

export default function CustomerRatingPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const orders = useOrderStore((state) => state.orders);
  const meta = useOrderStore((state) => state.meta);
  const loading = useOrderStore((state) => state.loading);
  const fetchOrders = useOrderStore((state) => state.fetchOrders);
  const rateOrder = useOrderStore((state) => state.rateOrder);

  const [filterTab, setFilterTab] = useState("ALL");
  const { page, perPage, setPage } = useResponsivePage(
    PAGE_SIZE_PRESETS.ORDER_LIST,
  );
  const [selectedStarsMap, setSelectedStarsMap] = useState({});
  const [hoveredStarsMap, setHoveredStarsMap] = useState({});
  const { isKeyPending: isSubmittingOrder, runKey: runSubmitRating } =
    useSubmitLock();
  const [lastRatedOrderId, setLastRatedOrderId] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const listTopRef = useRef(null);

  const isLoggedIn = Boolean(token && user);

  useEffect(() => {
    if (!isLoggedIn) return;
    const params = {
      status: "COMPLETED",
      page,
      per_page: perPage,
    };
    if (filterTab === "UNRATED") params.rated = "unrated";
    if (filterTab === "RATED") params.rated = "rated";
    fetchOrders(params);
  }, [isLoggedIn, fetchOrders, filterTab, page, perPage]);

  const completedOrders = orders.filter(
    (order) => String(order.current_status || "").toUpperCase() === "COMPLETED",
  );

  const unratedCount = completedOrders.filter((o) => Number(o.rating) === 0).length;
  const ratedCount = completedOrders.filter((o) => Number(o.rating) > 0).length;

  const filteredOrders = completedOrders;

  const handleFilterChange = (nextTab) => {
    setFilterTab(nextTab);
    setPage(1);
  };

  const handleSelectStar = (orderId, starValue) => {
    setSelectedStarsMap((prev) => ({
      ...prev,
      [orderId]: starValue,
    }));
  };

  const handleHoverStar = (orderId, starValue) => {
    setHoveredStarsMap((prev) => ({
      ...prev,
      [orderId]: starValue,
    }));
  };

  const handleSubmitRating = async (orderId) => {
    const score = selectedStarsMap[orderId];
    if (!score || score < 1 || score > 5) return;

    await runSubmitRating(orderId, async () => {
      setSubmitError("");
      try {
        await rateOrder(orderId, score);
        setLastRatedOrderId(orderId);
      } catch (err) {
        setSubmitError(
          err.response?.data?.message ||
            "Could not submit your rating. Please try again.",
        );
      }
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans pb-14">
      <section className="bg-[var(--bg-dark)] text-[var(--text-inverse)] border-b-4 border-[var(--btn-primary-default)] py-8">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[var(--btn-secondary-default)] text-[var(--text-inverse)] text-xs font-black uppercase tracking-wider mb-2">
              <Star size={13} fill="currentColor" />
              Customer Order Rating
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              Rate Your Completed Orders
            </h1>
            <p className="text-xs text-[var(--border-light)] mt-1">
              {isLoggedIn
                ? `@${user.username} • Each completed order can be rated once from 1 to 5 stars.`
                : "Sign in to rate your completed orders from 1 to 5 stars."}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 space-y-5">
        {!isLoggedIn ? (
          <div className="bg-[var(--bg-surface)] border-2 border-dashed border-[var(--border-divider)] p-10 text-center space-y-3">
            <Lock
              size={32}
              aria-hidden="true"
              className="mx-auto text-[var(--btn-primary-default)]"
            />
            <p className="text-base font-black uppercase text-[var(--text-primary)]">
              Sign in to rate your orders
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Log in to see your completed orders and submit your feedback.
            </p>
            <Link
              to="/auth/login?redirect=/rating"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] font-black text-xs uppercase"
            >
              Log in now <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <>
            {lastRatedOrderId && (
              <div className="bg-[var(--bg-surface)] border-2 border-[var(--status-success)] border-l-8 p-3.5 shadow-[var(--shadow-sm)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <CheckCircle2
                    size={18}
                    className="text-[var(--status-success)] shrink-0"
                  />
                  <span className="font-bold text-[var(--text-primary)]">
                    Thank you! Rating for <strong>#ORD-{lastRatedOrderId}</strong>{" "}
                    has been saved.
                  </span>
                </div>
              </div>
            )}

            {submitError && (
              <div className="bg-[var(--bg-badge-discount)] border-2 border-[var(--status-error)] p-3.5 text-xs font-bold text-[var(--status-error)]">
                {submitError}
              </div>
            )}

            <div
              ref={listTopRef}
              className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-3.5 shadow-[var(--shadow-sm)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 overflow-x-auto">
                {RATING_FILTER_TABS.map((tab) => {
                  const isActive = filterTab === tab.key;
                  const count =
                    isActive
                      ? meta.total
                      : tab.key === "ALL"
                        ? completedOrders.length
                        : tab.key === "UNRATED"
                          ? unratedCount
                          : ratedCount;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleFilterChange(tab.key)}
                      className={`px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider border-2 transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                          : "bg-[var(--bg-main)] text-[var(--text-primary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                      }`}
                    >
                      {tab.label}
                      {isActive ? ` (${count})` : ""}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-bold text-[var(--text-secondary)]">
                Waiting for rating:{" "}
                <strong className="text-[var(--btn-primary-default)]">
                  {unratedCount}
                </strong>
              </span>
            </div>

            {loading && completedOrders.length === 0 ? (
              <div className="space-y-3">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-32 animate-pulse border-2 border-[var(--border-light)] bg-[var(--bg-surface)]"
                  />
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-[var(--bg-surface)] border-2 border-dashed border-[var(--border-divider)] p-10 text-center space-y-2">
                <p className="text-base font-black uppercase text-[var(--text-primary)]">
                  No Completed Orders in This Filter
                </p>
                {filterTab !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => handleFilterChange("ALL")}
                    className="px-5 py-2 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)] font-black text-xs uppercase cursor-pointer"
                  >
                    Show All Completed Orders
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredOrders.map((order) => {
                  const isAlreadyRated = Number(order.rating) > 0;
                  const selectedStar = selectedStarsMap[order.order_id] || 0;
                  const hoveredStar = hoveredStarsMap[order.order_id] || 0;
                  const activeDisplayStar = isAlreadyRated
                    ? Number(order.rating)
                    : hoveredStar || selectedStar;
                  const isSubmitting = isSubmittingOrder(order.order_id);

                  return (
                    <div
                      key={order.order_id}
                      className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] hover:border-[var(--border-divider)] p-4 sm:p-5 shadow-[var(--shadow-sm)] flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="px-3 py-0.5 rounded-full bg-[var(--bg-dark)] text-[var(--text-inverse)] font-black text-xs">
                            #ORD-{order.order_id}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--status-success)] border border-[var(--status-success)] text-[11px] font-black uppercase">
                            COMPLETED
                          </span>
                          {order.updated_at && (
                            <span className="text-xs font-bold text-[var(--text-muted)] inline-flex items-center gap-1">
                              <Clock size={12} />
                              {formatOrderDate(order.updated_at)}
                            </span>
                          )}
                          <span className="text-sm font-black text-[var(--color-price)]">
                            ${Number(order.total).toFixed(2)}
                          </span>
                        </div>

                        {order.details && order.details.length > 0 && (
                          <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] flex items-start gap-1.5 pt-1">
                            <Utensils
                              size={14}
                              className="text-[var(--btn-primary-default)] shrink-0 mt-0.5"
                            />
                            <div className="space-y-0.5">
                              {order.details.map((item) => (
                                <div key={item.order_detail_id}>
                                  {item.quantity}x {item.name}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 md:pt-0 border-t md:border-t-0 border-[var(--border-light)] flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((starValue) => {
                            const isFilled = starValue <= activeDisplayStar;
                            return (
                              <button
                                key={starValue}
                                type="button"
                                disabled={isAlreadyRated || isSubmitting}
                                onClick={() =>
                                  handleSelectStar(order.order_id, starValue)
                                }
                                onMouseEnter={() =>
                                  !isAlreadyRated &&
                                  handleHoverStar(order.order_id, starValue)
                                }
                                onMouseLeave={() =>
                                  !isAlreadyRated &&
                                  handleHoverStar(order.order_id, 0)
                                }
                                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
                                  isAlreadyRated
                                    ? "cursor-default bg-[var(--bg-main)] border-[var(--border-divider)]"
                                    : "cursor-pointer bg-[var(--bg-main)] hover:bg-[var(--bg-hero)] border-[var(--border-divider)] hover:border-[var(--btn-secondary-default)]"
                                }`}
                                title={`${starValue} Star${starValue > 1 ? "s" : ""}`}
                              >
                                <Star
                                  size={18}
                                  fill={
                                    isFilled
                                      ? "var(--color-rating-star)"
                                      : "transparent"
                                  }
                                  className={
                                    isFilled
                                      ? "text-[var(--color-rating-star)]"
                                      : "text-[var(--text-muted)]"
                                  }
                                />
                              </button>
                            );
                          })}
                        </div>

                        {isAlreadyRated ? (
                          <span className="px-4 py-2 rounded-full bg-[var(--bg-subtle)] text-[var(--status-success)] border border-[var(--status-success)] font-black text-xs uppercase inline-flex items-center gap-1.5">
                            <CheckCircle2 size={14} />
                            Rated ({order.rating}/5)
                          </span>
                        ) : (
                          <LoadingButton
                            type="button"
                            loading={isSubmitting}
                            loadingText="Saving..."
                            disabled={!selectedStar}
                            spinnerSize={14}
                            onClick={() => handleSubmitRating(order.order_id)}
                            className={`inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full font-black text-xs uppercase tracking-wider transition-all ${
                              selectedStar && !isSubmitting
                                ? "bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] cursor-pointer"
                                : "bg-[var(--btn-primary-disabled)] text-[var(--text-inverse)] cursor-not-allowed"
                            }`}
                          >
                            {selectedStar
                              ? `Submit (${selectedStar}/5)`
                              : "Select 1-5 Stars"}
                          </LoadingButton>
                        )}
                      </div>
                    </div>
                  );
                })}
                <Pagination
                  currentPage={meta.current_page}
                  totalPages={meta.last_page}
                  totalItems={meta.total}
                  perPage={meta.per_page}
                  onPageChange={(nextPage) => {
                    setPage(nextPage);
                    scrollToSectionTop(listTopRef.current);
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
