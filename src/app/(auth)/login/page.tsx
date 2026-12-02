import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BarChart3, Boxes, ScanBarcode } from "lucide-react";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { STORE } from "@/lib/store";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

const FEATURES = [
  { icon: ScanBarcode, title: "Kasir yang cepat", text: "Cari produk, atur pesanan, terima tunai, QRIS atau debit, lalu cetak struk." },
  { icon: Boxes, title: "Stok selalu cocok", text: "Stok berkurang saat terjual dan bertambah dari barang masuk atau hasil sangrai." },
  { icon: BarChart3, title: "Laporan harian", text: "Omzet, produk terlaris dan jam ramai langsung terlihat di dashboard." },
];

export default async function LoginPage() {
  const user = await getUser();
  if (user) redirect(user.role === "admin" ? "/dashboard" : "/kasir");

  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <section className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm animate-rise">
            <h1 className="text-3xl font-bold">Selamat datang</h1>
            <p className="mt-2 mb-8 text-sm text-ink-3">Masuk untuk mulai melayani pelanggan {STORE.name}.</p>
            <LoginForm />
          </div>
        </div>
      </section>

      {/* Panel kanan hanya di layar lebar: apa saja yang bisa dikerjakan di aplikasi ini. */}
      <section className="hidden p-3 lg:block">
        <div className="flex h-full flex-col justify-center rounded-3xl bg-accent-soft px-14">
          <h2 className="max-w-md text-4xl leading-[1.15] font-bold">Satu aplikasi untuk kasir, stok dan laporan toko.</h2>
          <ul className="mt-10 max-w-md space-y-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-accent shadow-card">
                  <Icon className="size-5" strokeWidth={1.9} />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-ink-2">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
