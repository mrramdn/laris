"use client";

import { useEffect } from "react";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage title="Halaman gagal dimuat" text="Ada masalah saat mengambil data. Data yang sudah tersimpan tidak berubah. Coba muat ulang.">
      <Button variant="accent" onClick={() => retry()}>
        Coba lagi
      </Button>
    </StatusPage>
  );
}
