import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE_NAME = "LogicFood";
const DEFAULT_DESCRIPTION =
  "Order hot smashed Angus burgers, crispy buttermilk fried chicken, stone-baked pizzas, and value combo boxes with 25-minute fast delivery.";

const ROUTE_SEO_CONFIG = [
  {
    match: (p) => p === "/" || p === "/home",
    title: `${SITE_NAME} — Hot Burgers, Crispy Wings & Fast Delivery`,
    description: DEFAULT_DESCRIPTION,
    robots: "index, follow",
  },
  {
    match: (p) => p.startsWith("/menu"),
    title: `Full Menu & Combos | ${SITE_NAME}`,
    description:
      "Browse our complete menu of smashed burgers, crispy fried chicken, artisan pizzas, sides, drinks, and family combo boxes.",
    robots: "index, follow",
  },
  {
    match: (p) => p.startsWith("/cart"),
    title: `Your Cart | ${SITE_NAME}`,
    description: "Review your selected meals, sizes, and add-ons before checkout.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/checkout"),
    title: `Checkout | ${SITE_NAME}`,
    description: "Complete your fast food delivery order and redeem loyalty points.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/history"),
    title: `Order History & Tracking | ${SITE_NAME}`,
    description: "Track your live delivery status and view past food orders.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/rating"),
    title: `Rate Your Orders | ${SITE_NAME}`,
    description: "Rate completed orders and share your feedback.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/profile"),
    title: `My Profile & Addresses | ${SITE_NAME}`,
    description: "Manage your personal details, password, and saved delivery addresses.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/auth/login"),
    title: `Sign In | ${SITE_NAME}`,
    description: "Sign in to your account to order faster and earn reward points.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/auth/register"),
    title: `Create Account | ${SITE_NAME}`,
    description: "Register a new account and earn 10 loyalty points per dollar spent.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/auth/reset-password"),
    title: `Reset Password | ${SITE_NAME}`,
    description: "Recover access to your account.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/admin/home"),
    title: `Admin Dashboard | ${SITE_NAME}`,
    description: "Store revenue analytics, KPI overview, and live order queue.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/admin/product"),
    title: `Product Management | Admin — ${SITE_NAME}`,
    description: "Manage menu dishes, serving sizes, pricing, and availability.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/admin/combo"),
    title: `Combo Management | Admin — ${SITE_NAME}`,
    description: "Create and manage value meal boxes and combo promotions.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/admin/add_on"),
    title: `Add-on Management | Admin — ${SITE_NAME}`,
    description: "Manage extra toppings, sauces, drinks, and add-on categories.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/admin/setting"),
    title: `Homepage Banner Studio | Admin — ${SITE_NAME}`,
    description: "Upload banner images and configure customer homepage campaigns.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/admin/employee"),
    title: `Staff Directory | Admin — ${SITE_NAME}`,
    description: "Manage Administrator and Delivery Staff accounts.",
    robots: "noindex, nofollow",
  },
  {
    match: (p) => p.startsWith("/shipper"),
    title: `Delivery Partner Portal | ${SITE_NAME}`,
    description: "Accept pending orders and manage active deliveries in real time.",
    robots: "noindex, nofollow",
  },
];

function upsertMeta(attrName, attrValue, content) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function upsertCanonical(href) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

export function useRouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const matched = ROUTE_SEO_CONFIG.find((cfg) => cfg.match(pathname)) || {
      title: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      robots: "noindex, nofollow",
    };

    document.title = matched.title;
    upsertMeta("name", "description", matched.description);
    upsertMeta("name", "robots", matched.robots);
    upsertMeta("property", "og:title", matched.title);
    upsertMeta("property", "og:description", matched.description);
    upsertMeta("name", "twitter:title", matched.title);
    upsertMeta("name", "twitter:description", matched.description);

    if (typeof window !== "undefined") {
      const canonicalPath = pathname === "/home" ? "/" : pathname;
      upsertCanonical(`${window.location.origin}${canonicalPath}`);
    }
  }, [pathname]);
}
