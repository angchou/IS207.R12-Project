import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu as MenuIcon, X, Bike, LogOut } from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { useShipperOrderStore } from "../../store/useShipperOrderStore";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../common/LoadingButton";

export default function ShipperNavigationBar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname: currentPath } = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const resetStore = useShipperOrderStore((state) => state.resetStore);
  const { pending: loggingOut, run: runLogout } = useSubmitLock();

  const activeShipper = user || {
    account_id: 0,
    username: "shipper",
  };

  const handleLogout = async () => {
    await runLogout(async () => {
      await logout();
      resetStore();
      setIsMobileMenuOpen(false);
      navigate("/auth/login");
    });
  };

  const isPathActive = (path) => {
    return (
      currentPath === path ||
      (path === "/shipper/orders" &&
        (currentPath === "/shipper" || currentPath === "/shipper/pending")) ||
      (path === "/shipper/active" && currentPath.startsWith("/shipper/detail")) ||
      (path !== "/shipper" && currentPath.startsWith(path))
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
            to="/shipper/orders"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="p-2 bg-[var(--bg-subtle)] rounded-full group-hover:bg-[var(--bg-main)] transition-colors">
              <Bike size={28} className="text-[var(--btn-primary-default)]" />
            </div>
            <span className="font-black text-2xl tracking-tight text-[var(--text-primary)]">
              LogicFood
              <span className="text-[var(--btn-primary-default)]">Shipper</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center space-x-8 h-full">
            <Link
              to="/shipper/orders"
              aria-current={isPathActive("/shipper/orders") ? "page" : undefined}
              className={getDesktopLinkStyle("/shipper/orders")}
            >
              Pending Orders
            </Link>

            <Link
              to="/shipper/active"
              aria-current={isPathActive("/shipper/active") ? "page" : undefined}
              className={getDesktopLinkStyle("/shipper/active")}
            >
              Active Deliveries
            </Link>

            <Link
              to="/shipper/history"
              aria-current={
                isPathActive("/shipper/history") ? "page" : undefined
              }
              className={getDesktopLinkStyle("/shipper/history")}
            >
              Order History
            </Link>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-[var(--border-light)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Bike size={15} className="text-[var(--btn-primary-default)]" />
                <span>{activeShipper.username}</span>
                <span className="inline-flex items-center rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-black text-[var(--btn-secondary-default)]">
                  #{activeShipper.account_id}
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
              aria-controls="shipper-mobile-menu"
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
          id="shipper-mobile-menu"
          className="md:hidden bg-[var(--bg-surface)] border-t border-[var(--border-light)] shadow-[var(--shadow-lg)] absolute w-full left-0"
        >
          <div className="flex flex-col px-4 pt-2 pb-6 space-y-3">
            <Link
              to="/shipper/orders"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={isPathActive("/shipper/orders") ? "page" : undefined}
              className={getMobileLinkStyle("/shipper/orders")}
            >
              Pending Orders
            </Link>
            <Link
              to="/shipper/active"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={isPathActive("/shipper/active") ? "page" : undefined}
              className={getMobileLinkStyle("/shipper/active")}
            >
              Active Deliveries
            </Link>
            <Link
              to="/shipper/history"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-current={
                isPathActive("/shipper/history") ? "page" : undefined
              }
              className={getMobileLinkStyle("/shipper/history")}
            >
              Order History
            </Link>

            <hr className="border-[var(--border-light)] my-2" />

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-full bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)]">
                <span className="inline-flex items-center gap-2">
                  <Bike
                    size={16}
                    className="text-[var(--btn-primary-default)]"
                  />
                  {activeShipper.username}
                </span>
                <span className="text-xs font-black text-[var(--btn-secondary-default)]">
                  #{activeShipper.account_id}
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
