/** Keep route paths and collection photography reusable across navigation and pages. */
export const navigation = [
  { label: "Home", href: "/" },
  { label: "Browse", href: "/listings" },
  { label: "Categories", href: "/categories" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export const collections = [
  { name: "Footwear", slug: "footwear", image: "/images/zoorca/footwear.jpg" },
  { name: "Three Piece", slug: "three-piece", image: "/images/zoorca/three-piece.jpg" },
  { name: "Saree", slug: "saree", image: "/images/zoorca/saree.jpg" },
  { name: "T-Shirt", slug: "t-shirt", image: "/images/zoorca/t-shirt.jpg" },
  { name: "Panjabi", slug: "panjabi", image: "/images/zoorca/panjabi.jpg" },
] as const;
export const collectionHref = (slug: string) => `/listings?category=${encodeURIComponent(slug)}`;
