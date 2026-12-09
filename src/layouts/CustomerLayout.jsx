import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import patternImg from "../assets/background/login-pattern.png";

import CustomerNavigationBar from "../components/navigation_bars/CustomerNavigationBar";
import Footer from "../components/common/Footer";
import { useAuthStore } from "../store/useAuthStore";
import { useCartStore } from "../store/useCartStore";
import { useCatalogStore } from "../store/useCatalogStore";

export default function CustomerLayout() {
  const { pathname } = useLocation();
  const token = useAuthStore((state) => state.token);
  const fetchCatalog = useCatalogStore((state) => state.fetchCatalog);
  const fetchActiveBanner = useCatalogStore((state) => state.fetchActiveBanner);
  const fetchCart = useCartStore((state) => state.fetchCart);
  const refreshUser = useAuthStore((state) => state.refreshUser);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    fetchCatalog().catch(() => {});
    fetchActiveBanner().catch(() => {});
  }, [fetchCatalog, fetchActiveBanner]);

  useEffect(() => {
    if (token) {
      refreshUser().then((user) => {
        if (user && (!user.role_name || user.role_name.toLowerCase() === "customer")) {
          fetchCart();
        }
      });
    } else {
      fetchCart();
    }
  }, [token, fetchCart, refreshUser]);

  return (
    <div className="min-h-screen w-full flex flex-col relative bg-[var(--bg-main)] overflow-hidden">
      <div
        className="absolute inset-0 bg-repeat opacity-15 pointer-events-none z-0"
        style={{ backgroundImage: `url(${patternImg})` }}
      />

      <header className="relative z-10"></header>

      <main className="flex-1 flex-col justify-center items-center relative z-10 pt-[72px]">
        <CustomerNavigationBar />
        <Outlet />
      </main>

      <div className="relative z-5">
        <Footer />
      </div>
    </div>
  );
}
