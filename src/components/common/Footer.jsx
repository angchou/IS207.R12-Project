import { Link, useLocation } from "react-router-dom";
import { Flame, Phone, Mail, Clock, MapPin, ChevronRight } from "lucide-react";

const CUSTOMER_LINKS = [
  { label: "Home", to: "/home" },
  { label: "Full Menu", to: "/menu" },
  { label: "Combos & Deals", to: "/menu?category=combos" },
  { label: "Order History", to: "/history" },
  { label: "Rate Orders", to: "/rating" },
  { label: "My Profile & Addresses", to: "/profile" },
];

const ADMIN_LINKS = [
  { label: "Dashboard Overview", to: "/admin/home" },
  { label: "Products Management", to: "/admin/product" },
  { label: "Combos Management", to: "/admin/combo" },
  { label: "Add-ons Management", to: "/admin/add_on" },
  { label: "Homepage Banner Studio", to: "/admin/setting" },
  { label: "Staff Directory", to: "/admin/employee" },
];

const SHIPPER_LINKS = [
  { label: "Pending Orders Queue", to: "/shipper/orders" },
  { label: "Active Deliveries", to: "/shipper/active" },
  { label: "Delivery History", to: "/shipper/history" },
];

export default function Footer() {
  const { pathname } = useLocation();

  const isAdmin = pathname.startsWith("/admin");
  const isShipper = pathname.startsWith("/shipper");

  const homePath = isAdmin
    ? "/admin/home"
    : isShipper
      ? "/shipper/orders"
      : "/home";

  const brandSuffix = isAdmin ? "Admin" : isShipper ? "Shipper" : "Food";
  const brandPrefix = isAdmin || isShipper ? "LogicFood" : "Logic";
  const navLinks = isAdmin
    ? ADMIN_LINKS
    : isShipper
      ? SHIPPER_LINKS
      : CUSTOMER_LINKS;

  return (
    <footer className="w-full text-[var(--text-inverse,#ffffff)] border-t-4 border-[var(--btn-primary-default)] bg-[var(--bg-dark,#230b0b)]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-10">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <Link
              to={homePath}
              className="inline-flex items-center gap-2.5 group focus:outline-none"
            >
              <div className="p-2 bg-[var(--bg-subtle)] rounded-full group-hover:bg-[var(--bg-main)] transition-colors">
                <Flame
                  size={26}
                  className="text-[var(--btn-primary-default)]"
                />
              </div>
              <span className="font-black text-2xl tracking-tight text-[var(--text-inverse,#ffffff)]">
                {brandPrefix}
                <span className="text-[var(--btn-primary-default)]">
                  {brandSuffix}
                </span>
              </span>
            </Link>

            <p className="text-xs text-[var(--border-light)]/85 leading-relaxed max-w-xs">
              Serving hot, crispy, and mouthwatering fast food crafted from 100%
              fresh ingredients with 25-minute express delivery every day.
            </p>
          </div>

          {/* Column 2: Fast Navigation (Role-aware & Clickable) */}
          <div>
            <h4 className="font-black text-xs uppercase tracking-widest text-[var(--btn-secondary-default)] mb-4">
              Fast Navigation
            </h4>
            <ul className="space-y-2.5 text-xs font-semibold">
              {navLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1.5 text-[var(--border-light)]/85 hover:text-[var(--btn-secondary-default)] transition-colors"
                  >
                    <ChevronRight
                      size={13}
                      className="text-[var(--btn-primary-default)] shrink-0"
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Operating Hours */}
          <div>
            <h4 className="font-black text-xs uppercase tracking-widest text-[var(--btn-secondary-default)] mb-4">
              Operating Hours
            </h4>
            <div className="space-y-3 text-xs text-[var(--border-light)]/85 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <Clock
                  size={15}
                  className="text-[var(--btn-primary-default)] shrink-0 mt-0.5"
                />
                <div>
                  <p className="font-bold text-[var(--text-inverse)]">
                    Monday – Sunday
                  </p>
                  <p>08:00 AM – 11:30 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin
                  size={15}
                  className="text-[var(--btn-secondary-default)] shrink-0 mt-0.5"
                />
                <div>
                  <p className="font-bold text-[var(--text-inverse)]">
                    Late Night Delivery
                  </p>
                  <p>Available daily until 01:00 AM</p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 4: Customer Support */}
          <div>
            <h4 className="font-black text-xs uppercase tracking-widest text-[var(--btn-secondary-default)] mb-4">
              Customer Support
            </h4>
            <ul className="space-y-3 text-xs text-[var(--border-light)]/85">
              <li>
                <a
                  href="tel:19008888"
                  className="inline-flex items-center gap-2.5 hover:text-[var(--btn-secondary-default)] transition-colors"
                >
                  <Phone
                    size={15}
                    className="text-[var(--btn-primary-default)] shrink-0"
                  />
                  <span>
                    Hotline:{" "}
                    <strong className="text-[var(--text-inverse)]">
                      1900-8888
                    </strong>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@logicfood.com"
                  className="inline-flex items-center gap-2.5 hover:text-[var(--btn-secondary-default)] transition-colors"
                >
                  <Mail
                    size={15}
                    className="text-[var(--btn-secondary-default)] shrink-0"
                  />
                  <span>support@logicfood.com</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--border-light)]/70">
          <p>© {new Date().getFullYear()} LogicFood. All rights reserved.</p>
          {!isAdmin && !isShipper && (
            <div className="flex items-center gap-4 font-semibold">
              <Link
                to="/menu"
                className="hover:text-[var(--text-inverse)] transition-colors"
              >
                Menu
              </Link>
              <Link
                to="/cart"
                className="hover:text-[var(--text-inverse)] transition-colors"
              >
                Cart
              </Link>
              <Link
                to="/profile"
                className="hover:text-[var(--text-inverse)] transition-colors"
              >
                Account
              </Link>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
