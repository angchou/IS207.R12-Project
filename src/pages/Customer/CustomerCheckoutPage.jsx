import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  ChevronRight,
  Coins,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import CartItem from "../../components/customer/CartItem";
import CheckoutField from "../../components/customer/CheckoutField";
import CheckoutSection from "../../components/customer/CheckoutSection";
import PaymentGatewayPanel from "../../components/customer/PaymentGatewayPanel";
import TopHeader from "../../components/common/TopHeader";
import LoadingButton from "../../components/common/LoadingButton";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import { fetchShippingInfosApi } from "../../api/customerApi";
import { useAuthStore } from "../../store/useAuthStore";
import { useCartStore } from "../../store/useCartStore";
import { useCatalogStore } from "../../store/useCatalogStore";
import { useOrderStore } from "../../store/useOrderStore";
import {
  formatCurrency,
  getCartItemCount,
  getCartSubtotal,
} from "../../utils/cart";

function getPaymentMethodMeta(paymentName = "") {
  const lower = paymentName.toLowerCase();
  if (lower.includes("momo")) {
    return {
      key: "momo",
      icon: Smartphone,
      badge: "QR + Demo",
      description: "Scan MoMo QR / open MoMo Wallet or confirm via Demo Instant Pay.",
      submitLabel: "Continue to MoMo Payment",
    };
  }
  return {
    key: "cod",
    icon: Banknote,
    badge: "Cash",
    description: "Pay with cash directly to our delivery rider upon arrival.",
    submitLabel: "Place order",
  };
}

const actionStyle =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-default)] px-6 py-3.5 text-xs font-black uppercase tracking-wide text-[var(--text-inverse)] transition-colors hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] disabled:cursor-not-allowed disabled:bg-[var(--btn-primary-disabled)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]";
const linkStyle =
  "rounded font-bold hover:text-[var(--btn-primary-default)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]";

export default function CustomerCheckoutPage() {
  const [searchParams] = useSearchParams();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const cart = useCartStore((state) => state.cart);
  const paymentMethods = useCatalogStore((state) => state.paymentMethods);
  const placeOrder = useOrderStore((state) => state.placeOrder);
  const refreshOrderPaymentStatus = useOrderStore(
    (state) => state.refreshOrderPaymentStatus,
  );

  const [shippingInfos, setShippingInfos] = useState([]);
  const [selectedAddressMode, setSelectedAddressMode] = useState("new");
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [usedPointInput, setUsedPointInput] = useState(0);
  const [saveShippingInfo, setSaveShippingInfo] = useState(true);
  const { pending: submitting, run: runSubmitOrder } = useSubmitLock();
  const [pendingPayment, setPendingPayment] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [formError, setFormError] = useState("");
  const confirmationHeading = useRef(null);

  const isLoggedIn = Boolean(token && user);
  const paymentOrderQuery = Number(searchParams.get("payment_order") || 0);

  useEffect(() => {
    if (!isLoggedIn || !paymentOrderQuery) return;
    refreshOrderPaymentStatus(paymentOrderQuery)
      .then(({ order, paymentSession }) => {
        if (!order) return;
        if (String(order.payment_status || "").toUpperCase() === "PAID" || !paymentSession) {
          setPendingPayment(null);
          setReceipt(order);
        } else {
          setPendingPayment({ order, session: paymentSession });
        }
      })
      .catch(() => {});
  }, [isLoggedIn, paymentOrderQuery, refreshOrderPaymentStatus]);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetchShippingInfosApi()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setShippingInfos(list);
        if (list.length > 0) {
          setSelectedAddressMode(String(list[0].info_id));
        } else {
          setSelectedAddressMode("new");
        }
      })
      .catch(() => {
        setShippingInfos([]);
        setSelectedAddressMode("new");
      });
  }, [isLoggedIn]);

  useEffect(() => {
    if (receipt) confirmationHeading.current?.focus();
  }, [receipt]);

  const activeOrder = receipt || pendingPayment?.order || null;
  const items = activeOrder ? activeOrder.details : cart;
  const itemCount = getCartItemCount(items);
  const subtotal = activeOrder ? activeOrder.total : getCartSubtotal(items);
  const availablePoints = Number(user?.point || 0);
  const maxRedeemablePoints = Math.min(availablePoints, Math.floor(subtotal * 100));
  const effectiveUsedPoints = Math.max(
    0,
    Math.min(Number(usedPointInput) || 0, maxRedeemablePoints),
  );
  const pointDiscount = effectiveUsedPoints / 100;
  const finalTotal = activeOrder ? activeOrder.total : Math.max(0, subtotal - pointDiscount);

  const activePaymentMethod =
    paymentMethods.find(
      (m) => m.payment_id === (selectedPaymentId ?? paymentMethods[0]?.payment_id),
    ) || paymentMethods[0];
  const activePaymentMeta = getPaymentMethodMeta(activePaymentMethod?.payment_name);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const currentCart = useCartStore.getState().cart;
    if (currentCart.length === 0) return;

    const effectivePaymentId = selectedPaymentId ?? paymentMethods[0]?.payment_id;
    if (!effectivePaymentId) {
      setFormError("Please select a payment method.");
      return;
    }

    const formData = Object.fromEntries(new FormData(event.currentTarget));
    const payload = {
      payment_id: Number(effectivePaymentId),
      customer_note: String(formData.customer_note ?? "").trim() || null,
      used_point: effectiveUsedPoints,
    };

    if (selectedAddressMode !== "new") {
      payload.shipping_info_id = Number(selectedAddressMode);
    } else {
      payload.receiver_name = String(formData.receiver_name ?? "").trim();
      payload.phone_number = String(formData.phone_number ?? "").trim();
      payload.city = String(formData.city ?? "").trim();
      payload.district = String(formData.district ?? "").trim();
      payload.address = String(formData.address ?? "").trim();
      payload.save_shipping_info = saveShippingInfo;
    }

    await runSubmitOrder(async () => {
      setFormError("");
      try {
        const { order: createdOrder, paymentSession } = await placeOrder(payload);
        if (paymentSession && String(createdOrder.payment_status || "").toUpperCase() !== "PAID") {
          setPendingPayment({ order: createdOrder, session: paymentSession });
        } else {
          setReceipt(createdOrder);
        }
      } catch (error) {
        const apiErrors = error.response?.data?.errors;
        const firstError = apiErrors ? Object.values(apiErrors).flat()[0] : null;
        setFormError(
          firstError ||
            error.response?.data?.message ||
            "Could not place order. Please review your details and try again.",
        );
      }
    });
  };

  return (
    <div className="min-h-[65vh] font-sans text-[var(--text-primary)] selection:bg-[var(--btn-primary-default)] selection:text-[var(--text-inverse)]">
      <TopHeader />

      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-secondary)]"
        >
          <Link to="/home" className={linkStyle}>
            Home
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/cart" className={linkStyle}>
            Your cart
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page" className="text-[var(--btn-primary-default)]">
            Checkout
          </span>
        </nav>

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[var(--border-divider)] pb-6">
          <h1 className="text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Checkout
          </h1>
          {!activeOrder && cart.length > 0 && (
            <Link
              to="/cart"
              className={`${linkStyle} inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]`}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Back to cart
            </Link>
          )}
        </div>

        {!isLoggedIn ? (
          <section className="border-2 border-dashed border-[var(--border-divider)] bg-[var(--bg-surface)] px-6 py-14 text-center shadow-[var(--shadow-sm)]">
            <Lock
              size={36}
              aria-hidden="true"
              className="mx-auto mb-4 text-[var(--btn-primary-default)]"
            />
            <h2 className="text-2xl font-black uppercase tracking-tight">
              Sign in to place your order
            </h2>
            <p className="mb-6 mt-2 text-sm text-[var(--text-secondary)]">
              Log in to your customer account to sync your cart, use saved addresses, and earn loyalty points.
            </p>
            <Link to="/auth/login?redirect=/checkout" className={actionStyle}>
              Log in now <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        ) : items.length === 0 ? (
          <section className="border-2 border-dashed border-[var(--border-divider)] bg-[var(--bg-surface)] px-6 py-14 text-center shadow-[var(--shadow-sm)]">
            <ShoppingBag
              size={36}
              aria-hidden="true"
              className="mx-auto mb-4 text-[var(--btn-primary-default)]"
            />
            <h2 className="text-2xl font-black uppercase tracking-tight">
              Your cart is empty
            </h2>
            <p className="mb-6 mt-2 text-sm text-[var(--text-secondary)]">
              Add a meal before checking out.
            </p>
            <Link to="/menu" className={actionStyle}>
              Explore our menu <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            {receipt ? (
              <section className="border-2 border-[var(--border-light)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
                <CheckCircle2
                  size={36}
                  aria-hidden="true"
                  className="mb-4 text-[var(--status-success)]"
                />
                <h2
                  ref={confirmationHeading}
                  tabIndex={-1}
                  className="scroll-mt-24 text-2xl font-black uppercase tracking-tight focus:outline-none"
                >
                  {String(receipt.payment_status || "").toUpperCase() === "PAID"
                    ? "Payment successful & order confirmed"
                    : "Order placed successfully"}
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  Order #{receipt.order_id} has been received and is now pending kitchen confirmation.
                </p>
                {user?.email && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-main)] border border-[var(--border-light)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                    <Mail size={13} className="text-[var(--btn-primary-default)]" />
                    Confirmation email sent to <strong>{user.email}</strong>
                  </p>
                )}
                <dl className="my-6 space-y-4 border-y border-[var(--border-divider)] py-5 text-sm">
                  <div>
                    <dt className="font-bold">Recipient</dt>
                    <dd className="mt-1 wrap-break-word text-[var(--text-secondary)]">
                      {receipt.receiver_name} · {receipt.phone_number}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold">Delivery address</dt>
                    <dd className="mt-1 wrap-break-word text-[var(--text-secondary)]">
                      {receipt.full_address}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold">Payment method</dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
                      <span>{receipt.payment_name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase ${
                          String(receipt.payment_status || "").toUpperCase() === "PAID"
                            ? "bg-[var(--bg-main)] text-[var(--status-success)] border border-[var(--status-success)]/40"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {String(receipt.payment_status || "").toUpperCase() === "PAID"
                          ? "Paid"
                          : "Pay on Delivery"}
                      </span>
                    </dd>
                  </div>
                  {receipt.payment_reference && (
                    <div>
                      <dt className="font-bold">Payment reference</dt>
                      <dd className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                        {receipt.payment_reference}
                      </dd>
                    </div>
                  )}
                  {receipt.earned_point > 0 && (
                    <div>
                      <dt className="font-bold">Loyalty points earned</dt>
                      <dd className="mt-1 font-bold text-[var(--status-success)]">
                        +{receipt.earned_point} points
                      </dd>
                    </div>
                  )}
                  {receipt.customer_note && (
                    <div>
                      <dt className="font-bold">Order note</dt>
                      <dd className="mt-1 whitespace-pre-wrap wrap-break-word text-[var(--text-secondary)]">
                        {receipt.customer_note}
                      </dd>
                    </div>
                  )}
                </dl>
                <div className="flex flex-wrap items-center gap-4">
                  <Link to="/history" className={actionStyle}>
                    View order history <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/home"
                    className={`${linkStyle} text-sm text-[var(--text-secondary)]`}
                  >
                    Back to home
                  </Link>
                </div>
              </section>
            ) : pendingPayment ? (
              <PaymentGatewayPanel
                order={pendingPayment.order}
                paymentSession={pendingPayment.session}
                onPaymentConfirmed={(confirmedOrder) => {
                  setPendingPayment(null);
                  setReceipt(confirmedOrder);
                }}
              />
            ) : (
              <form id="customer-checkout" onSubmit={handleSubmit} className="space-y-6">
                <CheckoutSection title="Delivery details" icon={MapPin}>
                  {shippingInfos.length > 0 && (
                    <div className="mb-5 space-y-2">
                      <p className="text-xs font-black uppercase tracking-wider text-[var(--text-secondary)]">
                        Saved addresses
                      </p>
                      {shippingInfos.map((info) => {
                        const value = String(info.info_id);
                        const active = selectedAddressMode === value;
                        return (
                          <label
                            key={info.info_id}
                            className={`flex cursor-pointer items-start gap-3 border-2 p-3 transition-colors ${
                              active
                                ? "border-[var(--btn-primary-default)] bg-[var(--bg-badge-discount)]"
                                : "border-[var(--border-light)] hover:border-[var(--border-divider)]"
                            }`}
                          >
                            <input
                              type="radio"
                              name="address_selector"
                              value={value}
                              checked={active}
                              onChange={() => setSelectedAddressMode(value)}
                              className="mt-1 h-4 w-4 accent-[var(--btn-primary-default)]"
                            />
                            <div className="text-sm">
                              <p className="font-bold text-[var(--text-primary)]">
                                {info.receiver_name} · {info.phone_number}
                              </p>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {info.address}, {info.district}, {info.city}
                              </p>
                            </div>
                          </label>
                        );
                      })}

                      <label
                        className={`flex cursor-pointer items-center gap-3 border-2 p-3 transition-colors ${
                          selectedAddressMode === "new"
                            ? "border-[var(--btn-primary-default)] bg-[var(--bg-badge-discount)]"
                            : "border-[var(--border-light)] hover:border-[var(--border-divider)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address_selector"
                          value="new"
                          checked={selectedAddressMode === "new"}
                          onChange={() => setSelectedAddressMode("new")}
                          className="h-4 w-4 accent-[var(--btn-primary-default)]"
                        />
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          Use a new delivery address
                        </span>
                      </label>
                    </div>
                  )}

                  {selectedAddressMode === "new" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <CheckoutField
                        name="receiver_name"
                        label="Recipient name"
                        autoComplete="name"
                        maxLength={255}
                        required
                      />
                      <CheckoutField
                        name="phone_number"
                        label="Phone number"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={10}
                        pattern="[0-9]{10}"
                        title="Enter exactly 10 digits"
                        required
                      />
                      <CheckoutField
                        name="city"
                        label="City"
                        autoComplete="address-level1"
                        maxLength={255}
                        required
                      />
                      <CheckoutField
                        name="district"
                        label="District"
                        autoComplete="address-level2"
                        maxLength={255}
                        required
                      />
                      <div className="space-y-3 sm:col-span-2">
                        <CheckoutField
                          name="address"
                          label="Street address"
                          autoComplete="street-address"
                          maxLength={255}
                          required
                        />
                        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={saveShippingInfo}
                            onChange={(e) => setSaveShippingInfo(e.target.checked)}
                            className="h-4 w-4 accent-[var(--btn-primary-default)]"
                          />
                          Save this address for future orders
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="mt-4">
                    <CheckoutField
                      name="customer_note"
                      label="Order note (optional)"
                      multiline
                      rows={2}
                      maxLength={255}
                      placeholder="Door number or delivery instructions"
                    />
                  </div>
                </CheckoutSection>

                <CheckoutSection title="Payment method" icon={CreditCard}>
                  <div className="space-y-2.5">
                    {paymentMethods.map((method) => {
                      const isSelected =
                        (selectedPaymentId ?? paymentMethods[0]?.payment_id) ===
                        method.payment_id;
                      const meta = getPaymentMethodMeta(method.payment_name);
                      const MethodIcon = meta.icon;
                      return (
                        <label
                          key={method.payment_id}
                          className={`flex cursor-pointer items-start gap-3.5 border-2 p-3.5 transition-colors ${
                            isSelected
                              ? "border-[var(--btn-primary-default)] bg-[var(--bg-badge-discount)]"
                              : "border-[var(--border-light)] hover:border-[var(--border-divider)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment_id"
                            value={method.payment_id}
                            checked={isSelected}
                            onChange={() => setSelectedPaymentId(method.payment_id)}
                            className="mt-1 h-4 w-4 accent-[var(--btn-primary-default)]"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <MethodIcon
                                size={16}
                                className={
                                  meta.key === "momo"
                                    ? "text-[#A50064]"
                                    : "text-[var(--btn-primary-default)]"
                                }
                              />
                              <span className="font-black text-sm text-[var(--text-primary)]">
                                {method.payment_name}
                              </span>
                              <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-divider)] px-2 py-0.5 text-[10px] font-black uppercase text-[var(--text-secondary)]">
                                {meta.badge}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              {meta.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </CheckoutSection>

                {availablePoints > 0 && (
                  <CheckoutSection title="Loyalty points" icon={Coins}>
                    <div className="space-y-3 text-sm">
                      <p className="text-[var(--text-secondary)]">
                        Available balance:{" "}
                        <strong className="text-[var(--text-primary)]">
                          {availablePoints} points
                        </strong>{" "}
                        (100 points = $1.00 discount)
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="number"
                          min={0}
                          max={maxRedeemablePoints}
                          step={10}
                          value={usedPointInput}
                          onChange={(e) =>
                            setUsedPointInput(
                              Math.max(0, Math.min(Number(e.target.value) || 0, maxRedeemablePoints)),
                            )
                          }
                          className="w-36 border-2 border-[var(--border-divider)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-bold text-[var(--text-primary)]"
                        />
                        <button
                          type="button"
                          onClick={() => setUsedPointInput(maxRedeemablePoints)}
                          className="rounded-full border border-[var(--border-divider)] px-3.5 py-2 text-xs font-bold uppercase text-[var(--text-secondary)] hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] cursor-pointer"
                        >
                          Use max ({maxRedeemablePoints})
                        </button>
                      </div>
                    </div>
                  </CheckoutSection>
                )}
              </form>
            )}

            <CheckoutSection title="Order summary" icon={ShoppingBag}>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.order_detail_id ?? item.cart_detail_id}>
                    <CartItem item={item} compact readOnly={Boolean(activeOrder)} />
                  </li>
                ))}
              </ul>

              <dl className="mt-5 space-y-3 border-t border-[var(--border-divider)] pt-4 text-sm">
                <div className="flex justify-between gap-3 text-[var(--text-secondary)]">
                  <dt>Items</dt>
                  <dd className="font-bold">{itemCount}</dd>
                </div>
                {!activeOrder && pointDiscount > 0 && (
                  <div className="flex justify-between gap-3 text-[var(--status-success)]">
                    <dt>Points discount ({effectiveUsedPoints} pts)</dt>
                    <dd className="font-bold">-{formatCurrency(pointDiscount)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 text-lg font-black">
                  <dt>Order total</dt>
                  <dd aria-live="polite" className="text-[var(--color-price)]">
                    {formatCurrency(finalTotal)}
                  </dd>
                </div>
              </dl>

              {formError && (
                <p
                  role="alert"
                  className="mt-4 border border-[var(--status-error)] bg-[var(--bg-badge-discount)] p-4 text-sm font-bold text-[var(--status-error)]"
                >
                  {formError}
                </p>
              )}

              {!activeOrder && (
                <LoadingButton
                  type="submit"
                  form="customer-checkout"
                  loading={submitting}
                  loadingText="Processing order..."
                  spinnerSize={16}
                  className={`${actionStyle} mt-6 w-full cursor-pointer`}
                >
                  {activePaymentMeta.submitLabel}{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </LoadingButton>
              )}
            </CheckoutSection>
          </div>
        )}
      </div>
    </div>
  );
}
