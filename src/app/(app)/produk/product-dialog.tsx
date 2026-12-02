"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import type { RoastLevel } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, MoneyInput, Select, Textarea } from "@/components/ui/field";
import { DialogFooter, FormError, FormSection, digitsOnly } from "@/components/form-parts";
import { RoastLevelPicker } from "@/components/roast-level-picker";
import { Switch } from "@/components/switch";
import { formatNumber } from "@/lib/format";
import { saveProduct } from "./actions";
import { KIND_LABEL } from "./kinds";
import type { CategoryRow } from "./categories-view";
import type { ProductRow } from "./products-view";

type FormState = {
  sku: string;
  name: string;
  categoryId: string;
  price: string;
  description: string;
  trackStock: boolean;
  lowStockAt: string;
  active: boolean;
  initialStock: string;
  origin: string;
  process: string;
  roastLevel: RoastLevel | null;
  tastingNotes: string;
  weightGram: string;
};

const omit = (o: Record<string, string>, key: string) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));

const PROCESSES = ["Washed", "Natural", "Honey", "Semi-washed", "Wet-hulled", "Anaerobic"];

function initialState(p: ProductRow | null, categoryId: number | null, categories: CategoryRow[]): FormState {
  if (p) {
    return {
      sku: p.sku,
      name: p.name,
      categoryId: String(p.categoryId),
      price: String(p.price),
      description: p.description ?? "",
      trackStock: p.trackStock,
      lowStockAt: String(p.lowStockAt),
      active: p.active,
      initialStock: "",
      origin: p.origin ?? "",
      process: p.process ?? "",
      roastLevel: p.roastLevel,
      tastingNotes: p.tastingNotes ?? "",
      weightGram: p.weightGram ? String(p.weightGram) : "",
    };
  }
  const kind = categories.find((c) => c.id === categoryId)?.kind;
  return {
    sku: "",
    name: "",
    categoryId: categoryId ? String(categoryId) : "",
    price: "",
    description: "",
    trackStock: kind === "biji" || kind === "lainnya",
    lowStockAt: "5",
    active: true,
    initialStock: "",
    origin: "",
    process: "",
    roastLevel: null,
    tastingNotes: "",
    weightGram: kind === "biji" ? "200" : "",
  };
}

/** Formulir tambah dan ubah produk. Atribut biji hanya muncul untuk kategori berjenis biji. */
export function ProductDialog({
  open,
  product,
  categories,
  defaultCategoryId,
  onClose,
}: {
  open: boolean;
  product: ProductRow | null;
  categories: CategoryRow[];
  defaultCategoryId: number | null;
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialState(product, defaultCategoryId, categories));
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const isNew = product === null;
  const kind = categories.find((c) => String(c.id) === form.categoryId)?.kind;
  const isBean = kind === "biji";

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (fields[key]) setFields((f) => omit(f, key));
  }

  function changeCategory(id: string) {
    const next = categories.find((c) => String(c.id) === id)?.kind;
    setForm((f) => ({
      ...f,
      categoryId: id,
      // Untuk produk baru, jenis kategori menentukan bawaan yang paling mungkin benar.
      ...(isNew && next ? { trackStock: next !== "minuman", weightGram: next === "biji" && !f.weightGram ? "200" : f.weightGram } : {}),
    }));
    setFields((f) => omit(f, "categoryId"));
  }

  function close() {
    if (pending) return;
    onClose();
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await saveProduct({
        id: product?.id,
        sku: form.sku,
        name: form.name,
        categoryId: Number(form.categoryId) || 0,
        price: Number(form.price) || 0,
        description: form.description,
        trackStock: form.trackStock,
        lowStockAt: Number(form.lowStockAt) || 0,
        active: form.active,
        initialStock: isNew && form.trackStock ? Number(form.initialStock) || 0 : 0,
        origin: form.origin,
        process: form.process,
        roastLevel: isBean ? form.roastLevel : null,
        tastingNotes: form.tastingNotes,
        weightGram: isBean ? Number(form.weightGram) || null : null,
      });
      if (result.ok) {
        onClose();
      } else {
        setError(result.error);
        setFields(result.fields ?? {});
      }
    });
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={isNew ? "Tambah produk" : "Ubah produk"}
      description={isNew ? "Produk baru langsung tampil di layar kasir jika statusnya aktif." : `${product.name} · ${product.sku}`}
      className="sm:!max-w-2xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending) submit();
        }}
        noValidate
      >
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <Field label="Nama produk" error={fields.name} className="col-span-2">
            <Input value={form.name} onChange={(e) => update("name", e.target.value)} maxLength={100} autoFocus={isNew} placeholder="Mis. Es Kopi Susu Aren" aria-invalid={Boolean(fields.name)} />
          </Field>
          <Field label="SKU" error={fields.sku} hint="Kode unik, mis. ESP-009." className="col-span-2 sm:col-span-1">
            <Input
              value={form.sku}
              onChange={(e) => update("sku", e.target.value.toUpperCase().replace(/\s/g, ""))}
              maxLength={24}
              className="num"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={Boolean(fields.sku)}
            />
          </Field>
          <Field label="Kategori" error={fields.categoryId} className="col-span-2 sm:col-span-1">
            <Select value={form.categoryId} onChange={(e) => changeCategory(e.target.value)} aria-invalid={Boolean(fields.categoryId)}>
              <option value="" disabled>
                Pilih kategori
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({KIND_LABEL[c.kind].toLowerCase()})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Harga jual" error={fields.price} className="col-span-2 sm:col-span-1">
            <MoneyInput
              value={form.price ? formatNumber(Number(form.price)) : ""}
              onChange={(e) => update("price", digitsOnly(e.target.value, 99_999_999))}
              placeholder="0"
              aria-invalid={Boolean(fields.price)}
            />
          </Field>
          <Field label="Deskripsi" hint="Opsional. Tampil di kartu produk kasir." error={fields.description} className="col-span-2">
            <Textarea value={form.description} onChange={(e) => update("description", e.target.value)} maxLength={255} rows={2} className="!min-h-16" placeholder="Mis. Panas atau es" />
          </Field>
        </div>

        {isBean ? (
          <FormSection title="Biji kopi" hint="Tampil di kasir dan dipakai saat mencatat batch sangrai." className="mt-6">
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <Field label="Asal" error={fields.origin} className="col-span-2">
                <Input value={form.origin} onChange={(e) => update("origin", e.target.value)} maxLength={80} placeholder="Mis. Aceh Tengah · 1.500 mdpl" />
              </Field>
              <Field label="Proses" error={fields.process}>
                <Input value={form.process} onChange={(e) => update("process", e.target.value)} maxLength={40} list="proses-biji" placeholder="Washed" />
                <datalist id="proses-biji">
                  {PROCESSES.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </Field>
              <Field label="Berat per kantong" error={fields.weightGram}>
                <span className="relative block">
                  <Input
                    inputMode="numeric"
                    value={form.weightGram}
                    onChange={(e) => update("weightGram", digitsOnly(e.target.value, 100_000))}
                    className="num pr-8 text-right"
                    aria-invalid={Boolean(fields.weightGram)}
                  />
                  <span className="num pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-3">g</span>
                </span>
              </Field>
              <div className="col-span-2">
                <p className="mb-1.5 text-[13px] font-medium text-ink-2">Tingkat sangrai</p>
                <RoastLevelPicker value={form.roastLevel} onChange={(v) => update("roastLevel", v)} invalid={Boolean(fields.roastLevel)} />
                {fields.roastLevel ? <p className="mt-1 text-xs text-danger">{fields.roastLevel}</p> : null}
              </div>
              <Field label="Catatan rasa" error={fields.tastingNotes} className="col-span-2">
                <Input value={form.tastingNotes} onChange={(e) => update("tastingNotes", e.target.value)} maxLength={120} placeholder="Mis. Jeruk, teh hitam, gula merah" />
              </Field>
            </div>
          </FormSection>
        ) : null}

        <FormSection title="Stok" className="mt-6">
          <Switch
            checked={form.trackStock}
            onChange={(v) => update("trackStock", v)}
            label="Lacak stok"
            hint="Untuk barang jadi seperti biji kopi, makanan dan merchandise. Minuman yang dibuat per pesanan biasanya tidak dilacak."
          />
          {form.trackStock ? (
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
              <Field label="Batas menipis" hint="Diberi tanda saat stok sampai angka ini." error={fields.lowStockAt}>
                <Input inputMode="numeric" value={form.lowStockAt} onChange={(e) => update("lowStockAt", digitsOnly(e.target.value, 99_999))} className="num text-right" />
              </Field>
              {isNew ? (
                <Field label="Stok awal" hint="Opsional. Dicatat sebagai barang masuk." error={fields.initialStock}>
                  <Input inputMode="numeric" value={form.initialStock} onChange={(e) => update("initialStock", digitsOnly(e.target.value, 99_999))} placeholder="0" className="num text-right" />
                </Field>
              ) : (
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-ink-2">Stok sekarang</p>
                  <div className="flex h-10 items-center justify-between rounded-control bg-sunken px-3">
                    <span className="num text-sm font-medium">{formatNumber(product.stock)}</span>
                    <Link href="/stok" className="flex items-center gap-0.5 text-xs text-ink-2 hover:text-ink hover:underline">
                      Sesuaikan
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </div>
                  <p className="mt-1 text-xs text-ink-3">Diubah lewat halaman Stok.</p>
                </div>
              )}
            </div>
          ) : null}
        </FormSection>

        <FormSection title="Status" className="mt-6">
          <Switch
            checked={form.active}
            onChange={(v) => update("active", v)}
            label="Aktif"
            hint={form.active ? "Tampil di layar kasir dan bisa dijual." : "Disembunyikan dari kasir. Riwayat penjualannya tetap ada."}
          />
        </FormSection>

        <FormError message={error} />

        <DialogFooter>
          <Button variant="secondary" onClick={close} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" disabled={pending} className="min-w-32">
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {pending ? "Menyimpan…" : isNew ? "Tambah produk" : "Simpan"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
