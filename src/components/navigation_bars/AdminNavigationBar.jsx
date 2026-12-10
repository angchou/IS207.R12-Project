import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu as MenuIcon,
  X,
  Flame,
  ChevronDown,
  LogOut,
  Shield,
} from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../common/LoadingButton";

const ADMIN_CATALOG_MENU = [
  { id: "products", name: "Products Management", path: "/admin/product" },
  { id: "combos", name: "Combos Management", path: "/admin/combo" },
  { id: "addons", name: "Add-ons Management", path: "/admin/add_on" },
];

export default function AdminNavigationBar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname: currentPath } = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { pending: loggingOut, run: runLogout } = useSubmitLock();

  const handleLogout = async () => {
    await runLogout(async () => {
      await logout();
      setIsMobileMenuOpen(false);
      navigate("/auth/login");
    });
  };

  const isPathActive = (path) => {
    if (Array.isArray(path)) {
      return path.some(
        (p) =>
          currentPath === p || (p !== "/admin" && currentPath.startsWith(p)),
      );
    }
    return (
      currentPath === path ||
      (path === "/admin/home" && currentPath === "/admin") ||
      (path !== "/admin" && currentPath.startsWith(path))
    );
  };

  const getDesktopLinkStyle = (path) => {
    return isPathActive(path)
      ? "text-[var(--btn-primary-default)] font-bold border-b-2 border-[var(--btn-primary-default)] h-full flex items-center"
      : "text-[var(--text-secondary)] hover:text-[var(--btn-primary-default)] font-semibold h-full flex items-center transition-colors";
  };

  const getMobileLinkStyle = (path) => {
    return isPathActive(path)
      ? "text-[var(--btn-primary-default)] font-bold block px-3 py-3 bg-[var(--bg-subtle)] rounded-full"
      : "text-[var(--text-secondary)] font-semibold block px-3 py-3 hover:bg-[var(--bg-main)] rounded-full transition-colors";
  };

  return (
    <nav className="fixed top-0 z-50 w-full bg-[var(--bg-surface)] shadow-[var(--shadow-sm)] border-b border-[var(--border-light)] transition-all duration-300">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex justify-between items-center h-[72px]">
          {/* Logo */}
          <Link
            to="/admin/home"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="p-2 bg-[var(--bg-subtle)] rounded-full group-hover:bg-[var(--bg-main)] transition-colors">
              <Flame size={28} className="text-[var(--btn-primary-default)]" />
            </div>
            <span className="font-black text-2xl tracking-tight text-[var(--text-primary)]">
              LogicFood
              <span className="text-[var(--btn-primary-default)]">Admin</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center space-x-8 h-full">
            <Link
              to="/admin/home"
              aria-current={isPathActive("/admin/home") ? "page" : undefined}
              className={getDesktopLinkStyle("/admin/home")}
            >
              Home
            </Link>

            {/* Catalog Dropdown */}
            <div className="relative group h-full flex items-center">
              <Link
                to="/admin/product"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`${getDesktopLinkStyle([
                  "/admin/product",
                  "/admin/combo",
                  "/admin/add_on",
                ])} gap-1`}
              >
                Catalog{" "}
                <ChevronDown
                  size={16}
                  className="group-hover:rotate-180 transition-transform duration-300"
                />
              </Link>

              <div className="absolute top-full left-0 w-56 bg-[var(--bg-surface)] border border-[var(--border-light)] shadow-[var(--shadow-lg)] opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 transform translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 z-50 overflow-hidden">
                {ADMIN_CATALOG_MENU.map((item) => (
                  <Link
                    key={item.id}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-5 py-3 text-sm font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--btn-primary-default)] border-b border-[var(--border-light)] last:border-0 transition-colors"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>

            <Link
              to="/admin/setting"
              aria-current={isPathActive("/admin/setting") ? "page" : undefined}
              className={getDesktopLinkStyle("/admin/setting")}
            >
              Settings
            </Link>

            <Link
              to="/admin/employee"
              aria-current={
                isPathActive("/admin/employee") ? "page" : undefined
              }
              className={getDesktopLinkStyle("/admin/employee")}
            >
              Employees
            </Link>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-[var(--border-light)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Shield
                  size={15}
                  className="text-[var(--btn-primary-default)]"
                />
                <span>{user?.username || "Admin"}</span>
                <span className="inline-flex items-center rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-black text-[var(--btn-secondary-default)]">
                  {user?.role_name || "Admin"}
                </span>
              </div>
              <LoadingButton
                type="button"
                loading={loggingOut}
                loadingText="Logging out..."
                spinnerSize={15}
                icon={<LogOut size={15} />}
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-divider)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] transition-colors hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] cursor-pointer"
              >
                <span>Logout</span>
              </LoadingButton>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              aria-label={
                isMobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={isMobileMenuOpen}
              aria-controls="admin-mobile-menu"
              className="md:hidden text-[var(--text-primary)] hover:text-[var(--btn-primary-default)] focus:outline-none cursor-pointer"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={28} /> : <MenuIcon size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div
          id="admin-mobile-menu"
          className="md:hidden bg-[var(--bg-surface)] border-t border-[var(--border-light)] shadow-[var(--shadow-lg)] absolute w-full left-0"
        >
          <div className="flex flex-col px-4 pt-2 pb-6 space-y-3">
            <Link
              to="/admin/home"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={isPathActive("/admin/home") ? "page" : undefined}
              className={getMobileLinkStyle("/admin/home")}
            >
              Home
            </Link>

            <div className="text-[var(--text-secondary)] font-semibold block px-3 pt-2">
              Catalog Management
            </div>

            <div className="pl-4 border-l-2 border-[var(--border-light)] ml-3 space-y-2">
              {ADMIN_CATALOG_MENU.map((item) => (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-current={isPathActive(item.path) ? "page" : undefined}
                  className={getMobileLinkStyle(item.path)}
                >
                  {item.name}
                </Link>
              ))}
            </div>

            <Link
              to="/admin/setting"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={isPathActive("/admin/setting") ? "page" : undefined}
              className={getMobileLinkStyle("/admin/setting")}
            >
              Settings
            </Link>

            <Link
              to="/admin/employee"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={
                isPathActive("/admin/employee") ? "page" : undefined
              }
              className={getMobileLinkStyle("/admin/employee")}
            >
              Employees
            </Link>

            <hr className="border-[var(--border-light)] my-2" />

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-full bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)]">
                <span className="inline-flex items-center gap-2">
                  <Shield
                    size={16}
                    className="text-[var(--btn-primary-default)]"
                  />
                  {user?.username || "Admin"}
                </span>
                <span className="text-xs font-black text-[var(--btn-secondary-default)]">
                  {user?.role_name || "Admin"}
                </span>
              </div>
              <LoadingButton
                type="button"
                loading={loggingOut}
                loadingText="Logging out..."
                spinnerSize={18}
                icon={<LogOut size={18} />}
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 border-2 border-[var(--border-divider)] text-[var(--text-primary)] rounded-full font-bold transition-colors hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] cursor-pointer"
              >
                Logout
              </LoadingButton>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
