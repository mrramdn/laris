"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, Flame, LayoutDashboard, LogOut, Menu, Package, ReceiptText, ScanBarcode, Users, X } from "lucide-react";
import { logout } from "@/app/(auth)/login/actions";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/cn";
import type { CurrentUser } from "@/lib/auth";

const ITEMS = [
  { href: "/kasir", label: "Kasir", icon: ScanBarcode, admin: false, group: "Penjualan" },
  { href: "/transaksi", label: "Transaksi", icon: ReceiptText, admin: false, group: "Penjualan" },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, admin: true, group: "Kelola" },
  { href: "/produk", label: "Produk", icon: Package, admin: true, group: "Kelola" },
  { href: "/stok", label: "Stok", icon: Boxes, admin: true, group: "Kelola" },
  { href: "/beans", label: "Beans", icon: Flame, admin: true, group: "Kelola" },
  { href: "/pengguna", label: "Pengguna", icon: Users, admin: true, group: "Kelola" },
] as const;

function NavList({ user, onNavigate }: { user: CurrentUser; onNavigate?: () => void }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => !i.admin || user.role === "admin");
  const groups = [...new Set(items.map((i) => i.group))];

  return (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3" aria-label="Menu utama">
      {groups.map((group) => (
        <div key={group}>
          <p className="eyebrow mb-1.5 px-3">{group}</p>
          <ul className="space-y-0.5">
            {items
              .filter((i) => i.group === group)
              .map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex h-10 items-center gap-3 rounded-control px-3 text-sm font-semibold transition-colors",
                        active ? "bg-accent-soft text-accent-ink" : "text-ink-2 hover:bg-sunken hover:text-ink",
                      )}
                    >
                      <Icon className={cn("size-[18px]", active ? "text-accent" : "text-ink-3 group-hover:text-ink-2")} strokeWidth={1.9} />
                      {label}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserCard({ user }: { user: CurrentUser }) {
  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className="m-3 flex items-center gap-3 rounded-card border border-line bg-canvas p-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-ink">{initials}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-sm font-medium">{user.name}</span>
        <span className="block text-xs text-ink-3 capitalize">{user.role}</span>
      </span>
      <form action={logout}>
        <button
          type="submit"
          aria-label="Keluar"
          title="Keluar"
          className="flex size-9 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-danger-soft hover:text-danger"
        >
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

/** Navigasi aplikasi: sidebar tetap di layar lebar, bilah atas dengan laci di layar sempit. */
export function AppNav({ user }: { user: CurrentUser }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 pt-6 pb-7">
          <Logo />
        </div>
        <NavList user={user} />
        <UserCard user={user} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
        <Logo compact />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          className="flex size-10 items-center justify-center rounded-control hover:bg-sunken"
        >
          <Menu className="size-5" />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Tutup menu" onClick={() => setOpen(false)} className="absolute inset-0 animate-fade bg-ink/40" />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] animate-fade flex-col bg-surface shadow-pop">
            <div className="flex items-center justify-between px-5 pt-4 pb-5">
              <Logo />
              <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="flex size-10 items-center justify-center rounded-control hover:bg-sunken">
                <X className="size-5" />
              </button>
            </div>
            <NavList user={user} onNavigate={() => setOpen(false)} />
            <UserCard user={user} />
          </div>
        </div>
      ) : null}
    </>
  );
}
