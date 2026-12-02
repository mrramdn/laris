import { Bean, Coffee, Croissant, CupSoda, Droplets, Package, ShoppingBag, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type CategoryLike = { id: number; name: string; kind: "minuman" | "biji" | "lainnya" };

// Pasangan latar pastel dan warna ikon. Kategori mendapat warna menurut id-nya, jadi tetap sama di semua halaman.
const PALETTE = [
  { bg: "#fff1e7", fg: "#c2410c" },
  { bg: "#e0f2fe", fg: "#0369a1" },
  { bg: "#dcfce7", fg: "#15803d" },
  { bg: "#fef3c7", fg: "#b45309" },
  { bg: "#ffe4e6", fg: "#be123c" },
  { bg: "#ede9fe", fg: "#6d28d9" },
  { bg: "#ccfbf1", fg: "#0f766e" },
];

const BY_NAME: Array<[RegExp, LucideIcon]> = [
  [/espresso|kopi susu/i, Coffee],
  [/brew|seduh|filter/i, Droplets],
  [/non|teh|jus|soda/i, CupSoda],
  [/biji|bean/i, Bean],
  [/makan|roti|kue|pastry|snack/i, Croissant],
  [/alat|merch|aksesor/i, ShoppingBag],
];
const BY_KIND: Record<CategoryLike["kind"], LucideIcon> = { minuman: Coffee, biji: Bean, lainnya: Package };

export function categoryColor(id: number) {
  return PALETTE[(Math.max(id, 1) - 1) % PALETTE.length];
}

/** Kotak pastel berikon untuk sebuah kategori; dipakai di kartu produk dan baris tabel. */
export function CategoryIcon({ category, size = "md", className }: { category: CategoryLike; size?: "sm" | "md" | "lg"; className?: string }) {
  const Icon = BY_NAME.find(([re]) => re.test(category.name))?.[1] ?? BY_KIND[category.kind];
  const color = categoryColor(category.id);
  return (
    <span
      aria-hidden
      style={{ backgroundColor: color.bg, color: color.fg }}
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "sm" && "size-8 rounded-lg",
        size === "md" && "size-10 rounded-control",
        size === "lg" && "size-12 rounded-card",
        className,
      )}
    >
      <Icon className={size === "sm" ? "size-4" : size === "md" ? "size-5" : "size-6"} strokeWidth={1.9} />
    </span>
  );
}
