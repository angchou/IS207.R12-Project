import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeClosed,
  KeyRound,
  Mail,
  Send,
} from "lucide-react";
import { forgotPasswordApi, resetPasswordApi } from "../../api/authApi";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../../components/common/LoadingButton";

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (
      firstKey &&
      Array.isArray(data.errors[firstKey]) &&
      data.errors[firstKey][0]
    ) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || fallback;
}

export default function ForgotPasswordPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlToken = (searchParams.get("token") || "").trim();
  const urlEmail = (searchParams.get("email") || "").trim();
  const isResetMode = Boolean(urlToken && urlEmail);

  // Mode 1: Request reset link
  const [requestEmail, setRequestEmail] = useState(urlEmail);
  const { pending: sendingLink, run: runSendLink } = useSubmitLock();
  const [linkSentMessage, setLinkSentMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  // Mode 2: Set new password using token from email link
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { pending: resetting, run: runResetPassword } = useSubmitLock();
  const [resetSuccess, setResetSuccess] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleRequestResetLink = async (e) => {
    e.preventDefault();

    const cleanEmail = requestEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    await runSendLink(async () => {
      setError("");
      try {
        const res = await forgotPasswordApi(cleanEmail);
        setLinkSentMessage(
          res?.message ||
            "If an account matches that email address, we have sent a password reset link. Please check your inbox.",
        );
        setResendCooldown(60);
      } catch (err) {
        setError(
          extractApiError(
            err,
            "Unable to send reset email right now. Please try again later.",
          ),
        );
      }
    });
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Password confirmation does not match.");
      return;
    }

    await runResetPassword(async () => {
      setError("");
      try {
        const res = await resetPasswordApi({
          email: urlEmail,
          token: urlToken,
          password: newPassword,
          password_confirmation: confirmPassword,
        });
        setResetSuccess(
          res?.message ||
            "Your password has been reset successfully. Redirecting to login...",
        );
        setTimeout(() => {
          navigate("/auth/login?reset=1", { replace: true });
        }, 1800);
      } catch (err) {
        setError(
          extractApiError(
            err,
            "This password reset link is invalid or has expired. Please request a new one.",
          ),
        );
      }
    });
  };

  const switchToRequestNewLink = () => {
    setError("");
    setResetSuccess("");
    setLinkSentMessage("");
    setRequestEmail(urlEmail);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[var(--bg-surface)] p-8 border-2 border-[var(--border-light)] shadow-[var(--shadow-sm)]">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--bg-subtle)] text-[var(--btn-primary-default)] flex items-center justify-center mx-auto mb-3">
            {isResetMode ? <KeyRound size={22} /> : <Mail size={22} />}
          </div>
          <h1 className="text-2xl font-black uppercase text-[var(--text-primary)] tracking-tight">
            {isResetMode ? "Create New Password" : "Forgot Password"}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
            {isResetMode
              ? "Choose a strong new password for your LogicFood account."
              : "Enter your account email and we will send you a secure link to reset your password."}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 border border-[var(--status-error)] bg-[var(--bg-badge-discount)] text-[var(--status-error)] text-xs font-semibold flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p>{error}</p>
              {isResetMode && (
                <button
                  type="button"
                  onClick={switchToRequestNewLink}
                  className="underline font-bold cursor-pointer"
                >
                  Request a new reset link
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mode 2: Reset password via Email Web Link */}
        {isResetMode ? (
          resetSuccess ? (
            <div className="space-y-4 text-center">
              <div className="p-4 border border-[var(--status-success)] bg-[var(--bg-main)] text-xs font-semibold text-[var(--status-success)] space-y-2">
                <CheckCircle2 size={28} className="mx-auto" />
                <p className="text-sm font-black text-[var(--text-primary)]">
                  Password Updated!
                </p>
                <p>{resetSuccess}</p>
              </div>
              <Link
                to="/auth/login"
                className="inline-flex w-full items-center justify-center py-2.5 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] font-bold text-xs uppercase tracking-wider transition"
              >
                Sign In Now
              </Link>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                  Account Email
                </label>
                <input
                  type="email"
                  value={urlEmail}
                  readOnly
                  className="w-full px-3.5 py-2 rounded-full rounded-tl border border-[var(--border-divider)] bg-[var(--bg-main)] text-[var(--text-secondary)] text-sm font-semibold cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    minLength={6}
                    required
                    className="w-full py-2 px-3.5 pr-10 rounded-full rounded-tl border border-[var(--border-divider)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle new password visibility"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--btn-primary-default)] cursor-pointer"
                  >
                    {showPassword ? <Eye size={18} /> : <EyeClosed size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    minLength={6}
                    required
                    className="w-full py-2 px-3.5 pr-10 rounded-full rounded-tl border border-[var(--border-divider)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label="Toggle confirm password visibility"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--btn-primary-default)] cursor-pointer"
                  >
                    {showConfirm ? <Eye size={18} /> : <EyeClosed size={18} />}
                  </button>
                </div>
              </div>

              <LoadingButton
                type="submit"
                loading={resetting}
                loadingText="Updating Password..."
                className="w-full py-2.5 mt-2 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] disabled:opacity-60 text-[var(--text-inverse)] font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                Reset Password
              </LoadingButton>
            </form>
          )
        ) : linkSentMessage ? (
          /* Mode 1 Success: Reset link sent */
          <div className="space-y-4 text-center">
            <div className="p-4 border border-[var(--status-success)] bg-[var(--bg-main)] text-xs text-[var(--text-secondary)] space-y-2">
              <CheckCircle2
                size={28}
                className="mx-auto text-[var(--status-success)]"
              />
              <p className="text-sm font-black text-[var(--text-primary)]">
                Check Your Email
              </p>
              <p className="leading-relaxed">{linkSentMessage}</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                The reset link expires in 60 minutes. Check your spam/junk
                folder if you don&apos;t see it right away.
              </p>
            </div>

            <LoadingButton
              type="button"
              loading={sendingLink}
              loadingText="Sending..."
              disabled={resendCooldown > 0}
              onClick={handleRequestResetLink}
              className="w-full py-2.5 rounded-full border-2 border-[var(--border-divider)] bg-[var(--bg-surface)] hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] text-[var(--text-primary)] font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {resendCooldown > 0
                ? `Resend Link in ${resendCooldown}s`
                : "Resend Reset Link"}
            </LoadingButton>

            <button
              type="button"
              onClick={() => {
                setLinkSentMessage("");
                setError("");
              }}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--btn-primary-default)] cursor-pointer"
            >
              Try a different email address
            </button>
          </div>
        ) : (
          /* Mode 1 Form: Enter email to receive reset link */
          <form onSubmit={handleRequestResetLink} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={requestEmail}
                onChange={(e) => setRequestEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                required
                className="w-full px-3.5 py-2.5 rounded-full rounded-tl border border-[var(--border-divider)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] transition"
              />
            </div>

            <LoadingButton
              type="submit"
              loading={sendingLink}
              loadingText="Sending Reset Link..."
              spinnerSize={14}
              icon={<Send size={14} />}
              className="w-full py-2.5 mt-2 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] disabled:opacity-60 text-[var(--text-inverse)] font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Send Reset Link
            </LoadingButton>
          </form>
        )}

        <p className="text-center text-xs text-[var(--text-secondary)] mt-6">
          <Link
            to="/auth/login"
            className="font-semibold text-[var(--btn-primary-default)] hover:underline"
          >
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
