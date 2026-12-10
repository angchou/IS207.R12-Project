import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { useRouteSeo } from "./hooks/useRouteSeo";
import { useEnterNextField } from "./hooks/useEnterNextField";

// Lazy-loaded layouts & pages for fast initial load (route-based code splitting)
const AuthLayout = lazy(() => import("./layouts/AuthLayout"));
const LoginPage = lazy(() => import("./pages/AuthPage/LoginPage"));
const RegisterPage = lazy(() => import("./pages/AuthPage/RegisterPage"));
const ForgotPasswordPage = lazy(
  () => import("./pages/AuthPage/ForgotPasswordPage"),
);

const CustomerLayout = lazy(() => import("./layouts/CustomerLayout"));
const CustomerHomePage = lazy(() => import("./pages/Customer/CustomerHomePage"));
const CustomerMenuPage = lazy(() => import("./pages/Customer/CustomerMenuPage"));
const CustomerCartPage = lazy(() => import("./pages/Customer/CustomerCartPage"));
const CustomerCheckoutPage = lazy(
  () => import("./pages/Customer/CustomerCheckoutPage"),
);
const CustomerOrderHistoryPage = lazy(
  () => import("./pages/Customer/CustomerOrderHistoryPage"),
);
const CustomerRatingPage = lazy(
  () => import("./pages/Customer/CustomerRatingPage"),
);
const CustomerProfilePage = lazy(
  () => import("./pages/Customer/CustomerProfilePage"),
);

const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const AdminHomePage = lazy(() => import("./pages/Admin/AdminHomePage"));
const AdminSettingPage = lazy(() => import("./pages/Admin/AdminSettingPage"));
const AdminProductPage = lazy(() => import("./pages/Admin/AdminProductPage"));
const AdminAddOnPage = lazy(() => import("./pages/Admin/AdminAddOnPage"));
const AdminComboPage = lazy(() => import("./pages/Admin/AdminComboPage"));
const AdminEmployeePage = lazy(() => import("./pages/Admin/AdminEmployeePage"));

const ShipperLayout = lazy(() => import("./layouts/ShipperLayout"));
const ShipperPendingOrdersPage = lazy(
  () => import("./pages/Shipper/ShipperPendingOrdersPage"),
);
const ShipperOrderHistoryPage = lazy(
  () => import("./pages/Shipper/ShipperOrderHistoryPage"),
);
const ShipperOrderDetailPage = lazy(
  () => import("./pages/Shipper/ShipperOrderDetailPage"),
);

const ErrorPage = lazy(() => import("./pages/ErrorPage"));

function PageLoader() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--bg-main)] text-[var(--text-primary)]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-[var(--border-divider)] border-t-[var(--btn-primary-default)] animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-[var(--text-muted)]">
          Loading...
        </span>
      </div>
    </div>
  );
}

function App() {
  useRouteSeo();
  useEnterNextField();

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/auth" element={<AuthLayout />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ForgotPasswordPage />} />
        </Route>

        <Route path="" element={<CustomerLayout />}>
          <Route index element={<CustomerHomePage />} />
          <Route path="home" element={<CustomerHomePage />} />
          <Route path="menu" element={<CustomerMenuPage />} />
          <Route path="cart" element={<CustomerCartPage />} />
          <Route path="checkout" element={<CustomerCheckoutPage />} />
          <Route path="history" element={<CustomerOrderHistoryPage />} />
          <Route path="rating" element={<CustomerRatingPage />} />
          <Route path="profile" element={<CustomerProfilePage />} />
        </Route>

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminHomePage />} />
          <Route path="home" element={<AdminHomePage />} />
          <Route path="add_on" element={<AdminAddOnPage />} />
          <Route path="product" element={<AdminProductPage />} />
          <Route path="combo" element={<AdminComboPage />} />
          <Route path="setting" element={<AdminSettingPage />} />
          <Route path="employee" element={<AdminEmployeePage />} />
        </Route>

        <Route path="/shipper" element={<ShipperLayout />}>
          <Route index element={<ShipperPendingOrdersPage />} />
          <Route path="orders" element={<ShipperPendingOrdersPage />} />
          <Route path="pending" element={<ShipperPendingOrdersPage />} />
          <Route path="history" element={<ShipperOrderHistoryPage />} />
          <Route path="active" element={<ShipperOrderDetailPage />} />
          <Route path="detail" element={<ShipperOrderDetailPage />} />
          <Route path="detail/:orderId" element={<ShipperOrderDetailPage />} />
        </Route>

        <Route path="*" element={<ErrorPage />} />
      </Routes>
    </Suspense>
  );
}

export default App;
