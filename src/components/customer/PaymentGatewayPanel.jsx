import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/cart";
import { useOrderStore } from "../../store/useOrderStore";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../common/LoadingButton";

function formatVnd(amount) {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(Number(amount) || 0))} ₫`;
}

function CopyRow({ label, value, highlight = false, copiedKey, onCopy }) {
  const isCopied = copiedKey === label;

  return (
    <div
      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 border ${
        highlight
          ? "border-[#A50064]/40 bg-[#A50064]/5"
          : "border-[var(--border-light)] bg-[var(--bg-main)]"
      }`}
    >
      <div className="min-w-0">
        <span className="block text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
        <span
          className={`block text-xs sm:text-sm font-black truncate ${
            highlight ? "text-[#A50064]" : "text-[var(--text-primary)]"
          }`}
        >
          {value}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onCopy(label, value)}
        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border-divider)] bg-[var(--bg-surface)] text-[11px] font-bold text-[var(--text-secondary)] hover:border-[#A50064] hover:text-[#A50064] transition-colors cursor-pointer"
      >
        {isCopied ? (
          <>
            <Check size={12} className="text-[var(--status-success)]" />
            <span className="text-[var(--status-success)]">Copied</span>
          </>
        ) : (
          <>
            <Copy size={12} />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

export default function PaymentGatewayPanel({
  order,
  paymentSession,
  onPaymentConfirmed,
  compact = false,
}) {
  const confirmDemoPayment = useOrderStore((s) => s.confirmDemoPayment);
  const refreshOrderPaymentStatus = useOrderStore(
    (s) => s.refreshOrderPaymentStatus,
  );

  const [copiedKey, setCopiedKey] = useState("");
  const { pending: confirmingDemo, run: runDemoPay } = useSubmitLock();
  const { pending: checkingStatus, run: runManualCheck } = useSubmitLock();
  const [error, setError] = useState("");

  const isZeroTest = Boolean(paymentSession?.is_zero_amount_test);
  const momoInfo = paymentSession?.momo_info || null;

  // Poll backend every 4s for automatic MoMo IPN confirmation
  useEffect(() => {
    if (!order?.order_id) return undefined;
    if (String(order.payment_status || "").toUpperCase() === "PAID") {
      return undefined;
    }

    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await refreshOrderPaymentStatus(order.order_id);
        if (!active) return;
        if (
          res?.order &&
          String(res.order.payment_status || "").toUpperCase() === "PAID"
        ) {
          onPaymentConfirmed?.(res.order, res.paymentSession);
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 4000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [
    order?.order_id,
    order?.payment_status,
    refreshOrderPaymentStatus,
    onPaymentConfirmed,
  ]);

  const handleCopy = async (label, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
    } catch {
      const el = document.createElement("textarea");
      el.value = String(value);
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(""), 1800);
  };

  const handleDemoPay = async () => {
    if (!order?.order_id) return;
    await runDemoPay(async () => {
      setError("");
      try {
        const res = await confirmDemoPayment(order.order_id);
        if (res?.order) {
          onPaymentConfirmed?.(res.order, res.paymentSession);
        }
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            "Unable to complete demo MoMo payment. Please try again.",
        );
      }
    });
  };

  const handleManualCheck = async () => {
    if (!order?.order_id) return;
    await runManualCheck(async () => {
      setError("");
      try {
        const res = await refreshOrderPaymentStatus(order.order_id);
        if (
          res?.order &&
          String(res.order.payment_status || "").toUpperCase() === "PAID"
        ) {
          onPaymentConfirmed?.(res.order, res.paymentSession);
        } else {
          setError(
            "MoMo payment has not been detected yet. Wait a few seconds or use Demo Instant Pay.",
          );
        }
      } catch (err) {
        setError(
          err?.response?.data?.message || "Could not verify MoMo payment status.",
        );
      }
    });
  };

  return (
    <section
      className={`${
        compact
          ? "space-y-4"
          : "border-2 border-[var(--border-divider)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)] overflow-hidden"
      }`}
    >
      {/* MoMo Header */}
      <div
        className={`${
          compact ? "px-5 py-4" : "px-6 py-4"
        } flex flex-wrap items-center justify-between gap-3 text-[var(--text-inverse)] bg-[#A50064]`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <Smartphone size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-black uppercase tracking-widest opacity-80">
              Order #ORD-{order.order_id}
            </span>
            <h2 className="text-base sm:text-lg font-black uppercase tracking-tight">
              MoMo Wallet Payment
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isZeroTest && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--btn-secondary-default)] text-[var(--bg-dark)] text-[11px] font-black uppercase">
              0 ₫ Test Mode
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-black uppercase">
            <Clock size={12} /> Awaiting Payment
          </span>
        </div>
      </div>

      {/* Body */}
      <div className={`${compact ? "px-5 pb-5" : "p-6"} space-y-5`}>
        {error && (
          <div className="p-3 border border-[var(--status-error)] bg-[var(--bg-badge-discount)] text-xs font-bold text-[var(--status-error)] flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
          {/* Left: MoMo QR Code Frame */}
          <div className="flex flex-col items-center p-4 border-2 border-[var(--border-light)] bg-[var(--bg-main)] text-center space-y-3">
            {paymentSession?.qr_url ? (
              <div className="bg-white p-2.5 border border-[var(--border-divider)] shadow-[var(--shadow-sm)]">
                <img
                  src={paymentSession.qr_url}
                  alt={`MoMo QR for Order #${order.order_id}`}
                  className="w-48 h-48 object-contain"
                />
              </div>
            ) : (
              <div className="w-48 h-48 flex items-center justify-center border border-dashed border-[var(--border-divider)] bg-white text-xs text-[var(--text-muted)]">
                QR Unavailable
              </div>
            )}

            <div className="space-y-0.5">
              {isZeroTest ? (
                <>
                  <p className="text-lg font-black text-[var(--status-success)] tabular-nums">
                    0 ₫ (Free Test)
                  </p>
                  <p className="text-[11px] font-bold text-[var(--text-muted)] line-through tabular-nums">
                    {formatCurrency(
                      paymentSession?.original_amount_usd ?? order.total,
                    )}{" "}
                    ≈ {formatVnd(paymentSession?.original_amount_vnd)}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-black text-[var(--color-price)] tabular-nums">
                    {formatCurrency(paymentSession?.amount_usd ?? order.total)}
                  </p>
                  <p className="text-xs font-black text-[var(--text-secondary)] tabular-nums">
                    ≈ {formatVnd(paymentSession?.amount_vnd)}
                  </p>
                </>
              )}
            </div>

            <p className="text-[11px] text-[var(--text-muted)] leading-snug">
              {isZeroTest
                ? "Zero-cost test mode active: scanning will not charge real money."
                : "Scan with your MoMo app or open the MoMo payment gateway below."}
            </p>
          </div>

          {/* Right: MoMo Details & Actions */}
          <div className="space-y-3.5">
            <div className="space-y-2">
              <CopyRow
                label="MoMo Wallet Phone"
                value={momoInfo?.phone_number || "0901234567"}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyRow
                label="Wallet Owner"
                value={momoInfo?.wallet_owner || "LOGICFOOD MOMO WALLET"}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
              <CopyRow
                label="Transfer Reference (Required)"
                value={
                  momoInfo?.transfer_content ||
                  paymentSession?.payment_reference
                }
                highlight
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            </div>

            {paymentSession?.pay_url && (
              <a
                href={paymentSession.pay_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#A50064] hover:bg-[#8A0053] text-white font-black text-xs uppercase tracking-wider shadow-[var(--shadow-sm)] transition-colors"
              >
                <ExternalLink size={15} />
                Open MoMo Payment Gateway
              </a>
            )}

            {/* Demo Instant Pay Box */}
            {paymentSession?.allow_demo !== false && (
              <div className="p-3.5 border border-[var(--btn-secondary-default)]/50 bg-[var(--bg-hero)]/60 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-[var(--text-primary)]">
                  <ShieldCheck
                    size={14}
                    className="text-[var(--btn-secondary-default)]"
                  />
                  Demo Checkout Option
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Testing without a live MoMo transfer? Click below to simulate
                  an instant <strong>MoMo Wallet</strong> confirmation and send
                  your receipt email immediately.
                </p>
                <LoadingButton
                  type="button"
                  loading={confirmingDemo}
                  loadingText="Confirming Demo Payment..."
                  disabled={checkingStatus}
                  icon={<Zap size={15} />}
                  onClick={handleDemoPay}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] disabled:opacity-60 text-[var(--text-inverse)] font-black text-xs uppercase tracking-wider shadow-[var(--shadow-sm)] transition-colors cursor-pointer"
                >
                  {`Demo: Pay Instantly${isZeroTest ? " (0 ₫)" : ""} — MoMo`}
                </LoadingButton>
              </div>
            )}

            {/* Secondary Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={checkingStatus || confirmingDemo}
                onClick={handleManualCheck}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--border-divider)] bg-[var(--bg-main)] hover:border-[#A50064] hover:text-[#A50064] text-xs font-bold text-[var(--text-secondary)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  size={13}
                  className={checkingStatus ? "animate-spin" : ""}
                />
                {checkingStatus ? "Checking..." : "I Have Paid via MoMo"}
              </button>

              {!compact && (
                <Link
                  to="/history"
                  className="text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--btn-primary-default)] hover:underline"
                >
                  Pay later in Order History
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
