import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeClosed } from "lucide-react";
import { loginApi } from "../../api/authApi";
import { useAuthStore } from "../../store/useAuthStore";
import { useCartStore } from "../../store/useCartStore";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../../components/common/LoadingButton";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const { pending: loading, run } = useSubmitLock();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setAuth = useAuthStore((state) => state.setAuth);
  const syncGuestCart = useCartStore((state) => state.syncGuestCart);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await run(async () => {
      setError("");

      try {
        const data = await loginApi(formData);
        const { access_token, user } = data;

        setAuth(user, access_token);

        const redirect = searchParams.get("redirect");
        const role = (user.role_name || "").toLowerCase();

        if (role === "admin" || user.role_id === 2) {
          navigate(
            redirect && redirect.startsWith("/admin") ? redirect : "/admin/home",
          );
        } else if (role === "shipper" || user.role_id === 3) {
          navigate(
            redirect && redirect.startsWith("/shipper") ? redirect : "/shipper",
          );
        } else {
          await syncGuestCart();
          navigate(
            redirect &&
              redirect.startsWith("/") &&
              !redirect.startsWith("/admin") &&
              !redirect.startsWith("/shipper")
              ? redirect
              : "/home",
          );
        }
      } catch (err) {
        setError(err.response?.data?.message || "Email or password incorrect.");
      }
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[var(--bg-surface)] p-8 border border-[var(--border-light)] shadow-[var(--shadow-sm)]">
        <div className="mb-6">
          <h1 className="text-2xl text-center font-bold text-[var(--text-primary)] tracking-tight">
            LOGIN
          </h1>
        </div>

        {/* Thông báo đặt lại mật khẩu thành công */}
        {searchParams.get("reset") === "1" && !error && (
          <div className="mb-4 p-3 text-xs font-semibold rounded border border-[var(--status-success)] bg-[var(--bg-main)] text-[var(--status-success)]">
            Your password has been updated. Please sign in with your new password.
          </div>
        )}

        {/* Thông báo lỗi khi Đăng nhập thất bại */}
        {error && (
          <div className="mb-4 p-3 text-xs rounded border border-red-300 bg-red-50 text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
              Email
            </label>
            <input
              type="text"
              name="email"
              placeholder="JohnDoe@mail.com"
              required
              value={formData.email}
              onChange={handleChange}
              className="w-full px-3.5 py-2 rounded-full rounded-tl border border-[var(--border-divider)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--btn-primary-default)] transition"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                Password
              </label>
              <Link
                to="/auth/reset-password"
                className="text-xs text-[var(--text-muted)] hover:text-[var(--btn-primary-default)] transition"
              >
                Forgot your password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder={showPassword ? "123456" : "••••••••"}
                required
                value={formData.password}
                onChange={handleChange}
                className="w-full py-2 px-3.5 rounded-full rounded-tl border border-[var(--border-divider)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--btn-primary-default)] transition pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <Eye className="hover:text-[var(--btn-primary-default)] transition" />
                ) : (
                  <EyeClosed className="hover:text-[var(--btn-primary-default)] transition" />
                )}
              </button>
            </div>
          </div>

          <LoadingButton
            type="submit"
            loading={loading}
            loadingText="Logging in..."
            className="w-full py-2.5 mt-2 inline-flex items-center justify-center gap-2 bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] text-[var(--text-inverse)] font-bold text-sm transition cursor-pointer disabled:opacity-50"
          >
            Log In
          </LoadingButton>
        </form>

        <p className="text-center text-xs text-[var(--text-secondary)] mt-6">
          Don't have an account?{" "}
          <Link
            to="/auth/register"
            className="font-semibold text-[var(--btn-primary-default)] hover:underline"
          >
            Sign up now!
          </Link>
        </p>
      </div>
    </div>
  );
}
