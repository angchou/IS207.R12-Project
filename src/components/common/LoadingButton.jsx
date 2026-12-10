import { Loader2 } from "lucide-react";

/**
 * Shared button with built-in loading spinner, disabled guard, and accessible busy state.
 */
export default function LoadingButton({
  loading = false,
  loadingText,
  disabled = false,
  children,
  className = "",
  type = "button",
  icon = null,
  spinnerSize = 15,
  ...props
}) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      className={`disabled:opacity-70 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2
          size={spinnerSize}
          className="animate-spin shrink-0"
          aria-hidden="true"
        />
      ) : (
        icon
      )}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
