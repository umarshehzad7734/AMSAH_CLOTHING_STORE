/** Primary navigation model, shared by desktop nav, mobile drawer and footer. */

export type NavChild = { label: string; href: string };
export type NavItem = {
  label: string;
  href: string;
  /** Category slug this nav item maps to, when it is a collection. */
  slug?: string;
  children?: NavChild[];
  /** Renders in the muted-rose accent (used for Sale). */
  accent?: boolean;
};

export const mainNav: NavItem[] = [
  { label: "New In", href: "/collections/new-arrivals" },
  {
    label: "Women",
    href: "/collections/women",
    slug: "women",
    children: [
      { label: "Unstitched", href: "/collections/women?subcategory=unstitched" },
      { label: "Ready to Wear", href: "/collections/women?subcategory=ready-to-wear" },
      { label: "Kurtis", href: "/collections/women?subcategory=kurtis" },
      { label: "Formals", href: "/collections/women?subcategory=formals" },
      { label: "Dupattas & Scarves", href: "/collections/women?subcategory=dupattas" },
    ],
  },
  {
    label: "Girls",
    href: "/collections/girls",
    slug: "girls",
    children: [
      { label: "Frocks", href: "/collections/girls?subcategory=frocks" },
      { label: "Kurta Sets", href: "/collections/girls?subcategory=kurta-sets" },
      { label: "Party Wear", href: "/collections/girls?subcategory=party-wear" },
    ],
  },
  {
    label: "Boys",
    href: "/collections/boys",
    slug: "boys",
    children: [
      { label: "Kurta Shalwar", href: "/collections/boys?subcategory=kurta-shalwar" },
      { label: "Shirts", href: "/collections/boys?subcategory=shirts" },
      { label: "Waistcoats", href: "/collections/boys?subcategory=waistcoats" },
    ],
  },
  {
    label: "Kids",
    href: "/collections/kids",
    slug: "kids",
    children: [
      { label: "Newborn", href: "/collections/kids?subcategory=newborn" },
      { label: "Everyday", href: "/collections/kids?subcategory=everyday" },
      { label: "Occasion", href: "/collections/kids?subcategory=occasion" },
    ],
  },
  { label: "Sale", href: "/collections/sale", accent: true },
];

export const footerNav = {
  shop: [
    { label: "New Arrivals", href: "/collections/new-arrivals" },
    { label: "Women", href: "/collections/women" },
    { label: "Girls", href: "/collections/girls" },
    { label: "Boys", href: "/collections/boys" },
    { label: "Kids", href: "/collections/kids" },
    { label: "Sale", href: "/collections/sale" },
  ],
  help: [
    { label: "Contact Us", href: "/contact" },
    { label: "Track Your Order", href: "/track-order" },
    { label: "Shipping Policy", href: "/shipping-policy" },
    { label: "Returns & Exchange", href: "/returns-policy" },
    { label: "Size Guide", href: "/size-guide" },
  ],
  about: [
    { label: "Our Story", href: "/about" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
  account: [
    { label: "My Account", href: "/account" },
    { label: "My Orders", href: "/account/orders" },
    { label: "Wishlist", href: "/wishlist" },
    { label: "Cart", href: "/cart" },
  ],
};
