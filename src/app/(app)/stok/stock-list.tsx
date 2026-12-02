"use client";

import { useState } from "react";
import Link from "next/link";
import { Boxes, SlidersHorizontal } from "lucide-react";
import type { Category } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { CategoryIcon } from "@/components/category-icon";
import { StockBadge, StockBar } from "@/components/stock-level";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { AdjustDialog } from "./adjust-dialog";

export type StockRow = {
  id: number;
  sku: string;
  name: string;
  stock: number;
  lowStockAt: number;
  price: number;
  active: boolean;
  categoryId: number;
  categoryName: string;
  categoryKind: Category["kind"];
};

export function StockList({ rows }: { rows: StockRow[] }) {
  const [adjusting, setAdjusting] = useState<StockRow | null>(null);

  return (
    <Card>
      <CardHeader title="Stok barang" hint="Yang habis dan menipis ada di atas." />
      {rows.length === 0 ? (
        <EmptyState
          icon={<Boxes className="size-5" strokeWidth={1.9} />}
          title="Belum ada produk yang dilacak"
          description="Nyalakan Lacak stok pada produk seperti biji kopi, makanan atau merchandise."
          action={
            <Link href="/produk" className={buttonClass("secondary")}>
              Buka produk
            </Link>
          }
        />
      ) : (
        <Table className="!min-w-[680px]">
          <thead>
            <tr>
              <Th>Produk</Th>
              <Th className="text-right">Stok</Th>
              <Th className="text-right">Batas</Th>
              <Th>Status</Th>
              <Th className="w-0">
                <span className="sr-only">Aksi</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Tr key={r.id} className={cn(!r.active && "text-ink-3")}>
                <Td className="max-w-80">
                  <div className="flex items-center gap-3">
                    <CategoryIcon category={{ id: r.categoryId, name: r.categoryName, kind: r.categoryKind }} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.name}</p>
                      <p className="truncate text-xs text-ink-3">
                        <span className="num">{r.sku}</span> · {r.categoryName}
                      </p>
                    </div>
                  </div>
                </Td>
                <Td className="text-right">
                  <span className="inline-flex items-center gap-3">
                    <StockBar stock={r.stock} lowStockAt={r.lowStockAt} className="hidden sm:block" />
                    <span className={cn("num min-w-8 text-base font-semibold", r.stock < 1 && r.active && "text-danger")}>{formatNumber(r.stock)}</span>
                  </span>
                </Td>
                <Td className="num text-right text-ink-3">{formatNumber(r.lowStockAt)}</Td>
                <Td>{r.active ? <StockBadge stock={r.stock} lowStockAt={r.lowStockAt} showSafe /> : <Badge>Nonaktif</Badge>}</Td>
                <Td className="!py-2 pr-4">
                  <Button variant="secondary" size="sm" onClick={() => setAdjusting(r)}>
                    <SlidersHorizontal className="size-3.5" strokeWidth={1.9} />
                    Sesuaikan
                  </Button>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}

      <AdjustDialog key={adjusting?.id ?? "none"} product={adjusting} onClose={() => setAdjusting(null)} />
    </Card>
  );
}
