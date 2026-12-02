import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center">
      <Wordmark className="h-6" />
      <StatusPage code="404" title="Halaman tidak ditemukan" text="Alamat ini tidak ada di Laris. Periksa lagi tautannya, atau kembali ke halaman utama." className="min-h-0">
        <Link href="/" className={buttonClass("accent", "md")}>
          Ke halaman utama
        </Link>
      </StatusPage>
    </main>
  );
}
