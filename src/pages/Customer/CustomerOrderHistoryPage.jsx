import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, ClipboardList, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import CheckoutField from "../../components/CheckoutField";
import Dialog from "../../components/Dialog";
import OrderHistoryCard from "../../components/OrderHistoryCard";
import TopHeader from "../../components/TopHeader";
import { useAuthStore } from "../../store/useAuthStore";
import { useOrderStore } from "../../store/useOrderStore";

export default function CustomerOrderHistoryPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const orders = useOrderStore((state) => state.orders);
  const loading = useOrderStore((state) => state.loading);
  const error = useOrderStore((state) => state.error);
  const fetchOrders = useOrderStore((state) => state.fetchOrders);
  const cancelOrder = useOrderStore((state) => state.cancelOrder);

  const [cancelOrderId, setCancelOrderId] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const feedbackRef = useRef(null);

  const isLoggedIn = Boolean(token && user);

  useEffect(() => {
    if (isLoggedIn) {
      fetchOrders();
    }
  }, [isLoggedIn, fetchOrders]);

  useEffect(() => {
    if (feedback) feedbackRef.current?.focus();
  }, [feedback]);

  const requestCancel = (orderId) => {
    setFeedback(null);
    setCancelOrderId(orderId);
  };

  const confirmCancel = async (event) => {
    event.preventDefault();
    if (cancelling || cancelOrderId === null) return;

    const form = new FormData(event.currentTarget);
    const reason = String(form.get("cancel_reason") ?? "");

    setCancelling(true);
    try {
      await cancelOrder(cancelOrderId, reason);
      setFeedback({
        success: true,
        message: `Order #${cancelOrderId} was cancelled.`,
      });
    } catch (err) {
      setFeedback({
        success: false,
        message:
          err.response?.data?.message || "Only pending orders can be cancelled.",
      });
    } finally {
      setCancelling(false);
      setCancelOrderId(null);
    }
  };

  return (
    <div className="min-h-[65vh] font-sans text-[var(--text-primary)] selection:bg-[var(--btn-primary-default)] selection:text-[var(--text-inverse)]">
      <TopHeader />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]"
        >
          <Link
            to="/home"
            className="rounded hover:text-[var(--btn-primary-default)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            Home
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page" className="text-[var(--btn-primary-default)]">
            Order history
          </span>
        </nav>

        <h1 className="mb-6 border-b-2 border-[var(--border-divider)] pb-5 text-3xl font-black uppercase tracking-tight sm:text-4xl">
          Order history
        </h1>

        {feedback && (
          <p
            ref={feedbackRef}
            tabIndex={-1}
            role={feedback.success ? "status" : "alert"}
            className={`mb-4 scroll-mt-24 border border-[var(--border-light)] bg-[var(--bg-surface)] p-4 text-sm font-bold focus:outline-none ${
              feedback.success
                ? "text-[var(--status-success)]"
                : "text-[var(--status-error)]"
            }`}
          >
            {feedback.message}
          </p>
        )}

        {error && (
          <div className="mb-4 border border-[var(--status-error)] bg-[var(--bg-badge-discount)] p-4 text-sm font-bold text-[var(--status-error)]">
            {error}
          </div>
        )}

        {!isLoggedIn ? (
          <div className="border-2 border-dashed border-[var(--border-divider)] bg-[var(--bg-surface)] p-10 text-center">
            <Lock
              size={32}
              aria-hidden="true"
              className="mx-auto mb-3 text-[var(--btn-primary-default)]"
            />
            <h2 className="text-xl font-black uppercase">Sign in to view your orders</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Log in to track order status, view past receipts, or cancel pending orders.
            </p>
            <Link
              to="/auth/login?redirect=/history"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--btn-primary-default)] px-6 py-3 text-xs font-black uppercase tracking-wide text-[var(--text-inverse)] hover:bg-[var(--btn-primary-hover)]"
            >
              Log in now <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : loading && orders.length === 0 ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse border-2 border-[var(--border-light)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        ) : (
          <section aria-label="Your orders">
            {orders.length > 0 ? (
              <ul className="space-y-4">
                {orders.map((order) => (
                  <li key={order.order_id}>
                    <OrderHistoryCard
                      order={order}
                      onRequestCancel={requestCancel}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border-2 border-dashed border-[var(--border-divider)] bg-[var(--bg-surface)] p-8 text-center">
                <ClipboardList
                  size={28}
                  aria-hidden="true"
                  className="mx-auto mb-3 text-[var(--btn-primary-default)]"
                />
                <h2 className="text-xl font-black">You have no orders yet</h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Orders placed from your account will appear here.
                </p>
                <Link
                  to="/menu"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--btn-primary-default)] px-5 py-3 text-xs font-black uppercase tracking-wide text-[var(--text-inverse)] hover:bg-[var(--btn-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  Explore our menu <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>
        )}
      </div>

      {cancelOrderId !== null && (
        <Dialog
          onClose={() => !cancelling && setCancelOrderId(null)}
          labelledBy="cancel-order-title"
        >
          <form
            onSubmit={confirmCancel}
            className="space-y-4 overflow-y-auto p-5 sm:p-6"
          >
            <div>
              <h2 id="cancel-order-title" className="text-xl font-black">
                Cancel order #{cancelOrderId}?
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                The order will stay in your history as canceled.
              </p>
            </div>
            <CheckoutField
              name="cancel_reason"
              label="Reason (optional)"
              multiline
              rows={3}
              maxLength={255}
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelOrderId(null)}
                className="rounded-full border border-[var(--border-divider)] px-4 py-3 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
              >
                Keep order
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="rounded-full bg-[var(--btn-primary-default)] px-4 py-3 text-xs font-black text-[var(--text-inverse)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
              >
                {cancelling ? "Cancelling..." : "Confirm cancellation"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
