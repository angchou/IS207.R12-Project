import { ChevronDown, CreditCard, Star } from "lucide-react";
import CartItem from "./CartItem";
import DeliveryProgress from "../common/DeliveryProgress";
import LoadingButton from "../common/LoadingButton";
import { formatCurrency, getCartItemCount } from "../../utils/cart";
import { formatOrderDate, getLatestStatus, ORDER_STATUS } from "../../utils/orderHistory";

const statusColors = {
  PENDING: "bg-[var(--bg-subtle)] text-[var(--status-warning)]",
  PREPARING: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
  "IN TRANSIT": "bg-[var(--bg-main)] text-[var(--status-info)]",
  COMPLETED: "bg-[var(--bg-main)] text-[var(--status-success)]",
  CANCELED: "bg-[var(--bg-badge-discount)] text-[var(--status-error)]",
};

const paymentStatusBadge = {
  PAID: {
    label: "Paid",
    className:
      "bg-[var(--bg-main)] text-[var(--status-success)] border border-[var(--status-success)]/35",
  },
  PENDING: {
    label: "Awaiting Payment",
    className:
      "bg-[var(--bg-hero)] text-[var(--status-warning)] border border-[var(--status-warning)]/35",
  },
  FAILED: {
    label: "Payment Failed",
    className:
      "bg-[var(--bg-badge-discount)] text-[var(--status-error)] border border-[var(--status-error)]/35",
  },
  REFUNDED: {
    label: "Refunded",
    className:
      "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-divider)]",
  },
};

export default function OrderHistoryCard({
  order,
  onRequestCancel,
  onPayOnline,
  loadingPayment = false,
}) {
  const status = getLatestStatus(order);
  const placedAt = order.created_at || order.status_history?.[0]?.created_at;
  const itemCount = getCartItemCount(order.details);
  const canCancel = status === ORDER_STATUS.PENDING.status_name && Boolean(onRequestCancel);
  const canPayOnline = Boolean(order.can_pay_online && onPayOnline);
  const paymentStatusKey = String(order.payment_status || "UNPAID").toUpperCase();
  const paymentBadge =
    status === ORDER_STATUS.CANCELED.status_name && paymentStatusKey === "PENDING"
      ? null
      : paymentStatusBadge[paymentStatusKey] || null;
  const showProgress =
    status === ORDER_STATUS.PREPARING.status_name ||
    status === ORDER_STATUS["IN TRANSIT"].status_name;

  return (
    <article className="border-2 border-[var(--border-light)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-divider)] bg-[var(--bg-subtle)] p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-black tracking-tight">Order #{order.order_id}</h2>
          {placedAt && (
            <time dateTime={placedAt} className="mt-1 block text-xs text-[var(--text-secondary)]">
              {formatOrderDate(placedAt)}
            </time>
          )}
          {order.payment_name && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <span>Payment: {order.payment_name}</span>
              {paymentBadge && (
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${paymentBadge.className}`}
                >
                  {paymentBadge.label}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {order.rating > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-divider)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--text-primary)]">
              <Star size={12} fill="var(--color-rating-star)" className="text-[var(--color-rating-star)]" />
              {order.rating}/5
            </span>
          )}
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusColors[status] ?? ""}`}>
            {ORDER_STATUS[status]?.label ?? status}
          </span>
        </div>
      </header>

      <div className="space-y-4 p-4 sm:p-5">
        {showProgress && <DeliveryProgress order={order} />}

        {status === ORDER_STATUS.CANCELED.status_name && order.cancel_reason && (
          <p className="wrap-break-word text-sm text-[var(--text-secondary)]">
            <span className="font-bold">Cancellation reason:</span> {order.cancel_reason}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm text-[var(--text-secondary)]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
              <span aria-hidden="true"> · </span>
              <span className="font-black tabular-nums text-[var(--color-price)]">
                {formatCurrency(order.total)}
              </span>
            </p>
            {(order.earned_point > 0 || order.used_point > 0) && (
              <p className="text-xs text-[var(--text-secondary)]">
                {order.used_point > 0 ? `Used ${order.used_point} pts` : ""}
                {order.used_point > 0 && order.earned_point > 0 ? " · " : ""}
                {order.earned_point > 0 ? `Earned +${order.earned_point} pts` : ""}
              </p>
            )}
          </div>

          {(canPayOnline || canCancel) && (
            <div className="flex flex-wrap items-center gap-2">
              {canPayOnline && (
                <LoadingButton
                  type="button"
                  loading={loadingPayment}
                  loadingText="Opening..."
                  spinnerSize={13}
                  icon={<CreditCard size={13} />}
                  onClick={() => onPayOnline(order)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--btn-primary-default)] px-4 py-2 text-xs font-black uppercase tracking-wide text-[var(--text-inverse)] hover:bg-[var(--btn-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
                >
                  Pay Now
                </LoadingButton>
              )}
              {canCancel && (
                <button
                  type="button"
                  aria-label={`Cancel order #${order.order_id}`}
                  onClick={() => onRequestCancel(order.order_id)}
                  className="rounded-full border border-[var(--border-active)] px-4 py-2 text-xs font-bold text-[var(--status-error)] hover:bg-[var(--bg-badge-discount)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
                >
                  Cancel order
                </button>
              )}
            </div>
          )}
        </div>

        <details className="group border-t border-[var(--border-light)] pt-3">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--btn-primary-default)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
            <ChevronDown
              size={16}
              aria-hidden="true"
              className="transition-transform group-open:rotate-180"
            />
            View ordered items
          </summary>
          <ul className="mt-3 space-y-2">
            {(order.details || []).map((item) => (
              <li key={item.order_detail_id}>
                <CartItem item={item} compact readOnly horizontal />
              </li>
            ))}
          </ul>
        </details>
      </div>
    </article>
  );
}
