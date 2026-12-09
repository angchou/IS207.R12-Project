import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import patternImg from "../assets/background/login-pattern.png";

import ShipperNavigationBar from "../components/navigation_bars/ShipperNavigationBar";
import Footer from "../components/common/Footer";
import { useAuthStore } from "../store/useAuthStore";
import { useShipperOrderStore } from "../store/useShipperOrderStore";

export default function ShipperLayout() {
  const { pathname } = useLocation();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const fetchAll = useShipperOrderStore((state) => state.fetchAll);

  const isShipper =
    Boolean(token) &&
    (user?.role_id === 3 || user?.role_name?.toLowerCase() === "shipper");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!token) return;
    refreshUser().then((verifiedUser) => {
      if (
        verifiedUser &&
        (verifiedUser.role_id === 3 ||
          verifiedUser.role_name?.toLowerCase() === "shipper")
      ) {
        fetchAll().catch(() => {});
      }
    });
  }, [token, refreshUser, fetchAll]);

  if (!token || (user && !isShipper)) {
    return (
      <Navigate
        to={`/auth/login?redirect=${encodeURIComponent(pathname)}`}
        replace
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col relative bg-[var(--bg-main)] overflow-hidden">
      <div
        className="absolute inset-0 bg-repeat opacity-15 pointer-events-none z-0"
        style={{ backgroundImage: `url(${patternImg})` }}
      />

      <header className="relative z-10"></header>

      <main className="flex-1 flex-col justify-center items-center relative z-10 pt-[72px]">
        <ShipperNavigationBar />
        <Outlet />
      </main>

      <div className="relative z-5">
        <Footer />
      </div>
    </div>
  );
}
