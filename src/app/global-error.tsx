"use client";

/** Pengganti seluruh halaman saat layout utama gagal; tidak memakai gaya global, jadi gayanya ditulis di sini. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif", background: "#f6f7f9", color: "#1b1f27" }}>
        <title>Laris sedang bermasalah</title>
        <div style={{ textAlign: "center", padding: 24, maxWidth: 360 }}>
          <h1 style={{ fontSize: 22, margin: 0 }}>Laris sedang bermasalah</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: "#7b8494" }}>Aplikasi gagal dimuat. Coba lagi sebentar lagi.</p>
          <button onClick={() => retry()} style={{ marginTop: 8, height: 40, padding: "0 16px", border: 0, borderRadius: 8, background: "#ea580c", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
            Coba lagi
          </button>
        </div>
      </body>
    </html>
  );
}
