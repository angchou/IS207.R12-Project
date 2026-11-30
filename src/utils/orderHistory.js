// Maps database STATUS table names to customer-facing display labels.
export const ORDER_STATUS = {
  PENDING: { status_id: 1, status_name: "PENDING", label: "Pending" },
  PREPARING: { status_id: 2, status_name: "PREPARING", label: "Preparing" },
  "IN TRANSIT": { status_id: 3, status_name: "IN TRANSIT", label: "Out for delivery" },
  COMPLETED: { status_id: 4, status_name: "COMPLETED", label: "Completed" },
  CANCELED: { status_id: 5, status_name: "CANCELED", label: "Canceled" },
};

export const DELIVERY_STEPS = [
  { status: ORDER_STATUS.PENDING, title: "Order placed" },
  { status: ORDER_STATUS.PREPARING, title: "Preparing" },
  { status: ORDER_STATUS["IN TRANSIT"], title: "Out for delivery" },
  { status: ORDER_STATUS.COMPLETED, title: "Completed" },
];

export function getLatestStatus(order) {
  if (order?.current_status) {
    return String(order.current_status).toUpperCase();
  }
  const latest = order?.status_history?.at(-1)?.status_name;
  return latest ? String(latest).toUpperCase() : "PENDING";
}

const orderDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatOrderDate(dateString) {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return String(dateString);
  return orderDateFormatter.format(parsed);
}
