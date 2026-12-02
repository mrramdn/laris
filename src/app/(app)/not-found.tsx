import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui/button";

/** Tampil di dalam kerangka aplikasi saat data yang dibuka tidak ada, misalnya nomor transaksi yang salah. */
export default function NotFound() {
  return (
    <StatusPage code="404" title="Data tidak ditemukan" text="Data yang dibuka tidak ada atau sudah dihapus.">
      <Link href="/transaksi" className={buttonClass("secondary", "md")}>
        Lihat transaksi
      </Link>
      <Link href="/kasir" className={buttonClass("accent", "md")}>
        Ke kasir
      </Link>
    </StatusPage>
  );
}
