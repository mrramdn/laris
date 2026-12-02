/*
  Mode demo (DEMO_TOPUP=true, atau SEED_ON_EMPTY=true bila DEMO_TOPUP tidak diisi): tiap sepuluh menit server
  menambah penjualan contoh sampai jam sekarang. Lihat src/lib/demo.ts.
*/
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if ((process.env.DEMO_TOPUP ?? process.env.SEED_ON_EMPTY) !== "true") return;
  const flags = globalThis as unknown as { larisDemoTimer?: boolean };
  if (flags.larisDemoTimer) return;
  flags.larisDemoTimer = true;

  const run = async () => {
    try {
      const { topUpDemoSales } = await import("@/lib/demo");
      const added = await topUpDemoSales();
      if (added > 0) console.log(`mode demo: ${added} penjualan contoh ditambahkan`);
    } catch (err) {
      console.error("mode demo gagal menambah penjualan", err);
    }
  };
  setTimeout(run, 15_000).unref();
  setInterval(run, 10 * 60_000).unref();
}
