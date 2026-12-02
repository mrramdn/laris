import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  const user = await getUser();
  if (user) redirect(user.role === "admin" ? "/dashboard" : "/kasir");

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Logo className="mb-6" />
        <div className="rounded-card border border-line bg-surface p-6 sm:p-7">
          <h1 className="mb-5 text-xl font-bold">Masuk</h1>
          <LoginForm />
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-3">
          Aplikasi tugas kuliah untuk mencatat penjualan dan stok. Tidak terhubung ke payment gateway: pembayaran hanya
          dicatat, tidak diproses.
        </p>
      </div>
    </main>
  );
}
