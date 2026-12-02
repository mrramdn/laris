"use client";

import { useState, useTransition } from "react";
import { Check, LoaderCircle, Plus, RotateCcw } from "lucide-react";
import type { RoastLevel } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { DialogFooter, FormError, digitsOnly } from "@/components/form-parts";
import { RoastLevelPicker } from "@/components/roast-level-picker";
import { cn } from "@/lib/cn";
import { formatNumber, ROAST_LABEL } from "@/lib/format";
import { createBatch } from "./actions";
import { formatPercent, lossPercent } from "./loss";

export type BeanOption = {
  id: number;
  name: string;
  sku: string;
  roastLevel: RoastLevel | null;
  weightGram: number | null;
  trackStock: boolean;
  stock: number;
  lastGreenBean: string | null;
};

type Saved = { code: string; bags: number; stock: number | null; productName: string };

/** Kepala halaman Beans beserta tombol dan dialog "Catat batch". */
export function BatchHeader({ beans, today }: { beans: BeanOption[]; today: string }) {
  const [open, setOpen] = useState(false);
  // Dinaikkan setiap kali dialog dibuka supaya formulirnya selalu mulai bersih.
  const [round, setRound] = useState(0);

  return (
    <>
      <PageHeader
        title="Beans"
        description="Catatan batch roasting: berat green beans dan roasted beans, weight loss, dan kantong yang masuk ke stok."
        action={
          <Button
            onClick={() => {
              setRound((r) => r + 1);
              setOpen(true);
            }}
            disabled={beans.length === 0}
            title={beans.length === 0 ? "Belum ada produk beans yang aktif" : undefined}
          >
            <Plus className="size-4" strokeWidth={2.2} />
            Catat batch
          </Button>
        }
      />
      <BatchDialog
        key={round}
        open={open}
        beans={beans}
        today={today}
        onClose={() => setOpen(false)}
        onAnother={() => setRound((r) => r + 1)}
      />
    </>
  );
}

function BatchDialog({
  open,
  beans,
  today,
  onClose,
  onAnother,
}: {
  open: boolean;
  beans: BeanOption[];
  today: string;
  onClose: () => void;
  onAnother: () => void;
}) {
  const [productId, setProductId] = useState(beans.length === 1 ? String(beans[0].id) : "");
  const [greenBean, setGreenBean] = useState(beans.length === 1 ? (beans[0].lastGreenBean ?? "") : "");
  const [roastDate, setRoastDate] = useState(today);
  const [roastLevel, setRoastLevel] = useState<RoastLevel | null>(beans.length === 1 ? beans[0].roastLevel : null);
  const [green, setGreen] = useState("");
  const [roasted, setRoasted] = useState("");
  // null berarti mengikuti saran; diisi begitu pengguna mengubah jumlah kantong sendiri.
  const [bagsInput, setBagsInput] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Saved | null>(null);
  const [pending, startTransition] = useTransition();

  const bean = beans.find((b) => String(b.id) === productId) ?? null;
  const greenG = Number(green) || 0;
  const roastedG = Number(roasted) || 0;
  const loss = lossPercent(greenG, roastedG);
  const heavier = greenG > 0 && roastedG >= greenG;
  const suggested = bean?.weightGram && roastedG > 0 ? Math.floor(roastedG / bean.weightGram) : null;
  const bags = bagsInput ?? (suggested !== null ? String(suggested) : "");
  const bagsN = Number(bags) || 0;
  const canUseSuggestion = bagsInput !== null && suggested !== null && bagsInput !== String(suggested);
  const overPacked = Boolean(bean?.weightGram && roastedG > 0 && bagsN * bean.weightGram! > roastedG);

  function clearField(key: string) {
    if (fields[key]) setFields((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== key)));
  }

  function pickBean(id: string) {
    const next = beans.find((b) => String(b.id) === id);
    const prev = bean;
    setProductId(id);
    clearField("productId");
    if (!next) return;
    // Isian yang masih berasal dari biji sebelumnya ikut diganti; yang sudah diketik sendiri dibiarkan.
    if (!greenBean || greenBean === prev?.lastGreenBean) setGreenBean(next.lastGreenBean ?? "");
    if (!roastLevel || roastLevel === prev?.roastLevel) setRoastLevel(next.roastLevel);
  }

  function close() {
    if (!pending) onClose();
  }

  function submit() {
    setError(null);
    if (!roastLevel) {
      setFields((f) => ({ ...f, roastLevel: "Pilih roast level." }));
      return;
    }
    startTransition(async () => {
      const result = await createBatch({
        productId: Number(productId) || 0,
        greenBean,
        roastDate,
        roastLevel,
        greenWeightGram: greenG,
        roastedWeightGram: roastedG,
        bagsProduced: bagsN,
        notes,
      });
      if (result.ok) {
        setSaved({ code: result.code, bags: result.bags, stock: result.stock, productName: bean?.name ?? "" });
      } else {
        setError(result.error);
        setFields(result.fields ?? {});
      }
    });
  }

  if (saved) {
    return (
      <Dialog open={open} onClose={onClose} title="Batch tersimpan" description={saved.code}>
        <div className="flex items-center gap-3 rounded-card bg-accent-soft p-4">
          <span className="flex size-10 shrink-0 animate-pop items-center justify-center rounded-full bg-accent text-white">
            <Check className="size-5" strokeWidth={2.6} />
          </span>
          <div className="min-w-0 text-accent-ink">
            {saved.bags > 0 ? (
              <>
                <p className="text-sm">Stok {saved.productName} bertambah</p>
                <p className="num text-2xl leading-7 font-semibold">
                  +{formatNumber(saved.bags)} kantong
                  {saved.stock !== null ? <span className="ml-2 text-sm font-medium">jadi {formatNumber(saved.stock)}</span> : null}
                </p>
              </>
            ) : (
              <p className="text-sm">Tidak ada kantong yang ditambahkan ke stok {saved.productName}.</p>
            )}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" size="lg" onClick={onAnother}>
            <RotateCcw className="size-4" strokeWidth={1.9} />
            Catat batch lain
          </Button>
          <Button size="lg" onClick={onClose} autoFocus>
            Selesai
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={close} title="Catat batch" description="Kantong yang dihasilkan langsung ditambahkan ke stok beans." className="sm:!max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending) submit();
        }}
        noValidate
      >
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <Field label="Beans" error={fields.productId} className="col-span-2">
            <Select value={productId} onChange={(e) => pickBean(e.target.value)} autoFocus aria-invalid={Boolean(fields.productId)}>
              <option value="" disabled>
                Pilih beans
              </option>
              {beans.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.weightGram ? ` · ${b.weightGram} g` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nama green beans" hint="Nama dari pemasok, mis. grade atau lot." error={fields.greenBean} className="col-span-2 sm:col-span-1">
            <Input
              value={greenBean}
              onChange={(e) => {
                setGreenBean(e.target.value);
                clearField("greenBean");
              }}
              maxLength={100}
              placeholder="Mis. Gayo Atu Lintang grade 1"
              aria-invalid={Boolean(fields.greenBean)}
            />
          </Field>
          <Field label="Tanggal roasting" error={fields.roastDate} className="col-span-2 sm:col-span-1">
            <Input
              type="date"
              value={roastDate}
              max={today}
              onChange={(e) => {
                setRoastDate(e.target.value);
                clearField("roastDate");
              }}
              className="num"
              aria-invalid={Boolean(fields.roastDate)}
            />
          </Field>
          <div className="col-span-2">
            <p className="mb-1.5 text-[13px] font-medium text-ink-2">
              Roast level
              {bean?.roastLevel && roastLevel !== bean.roastLevel ? <span className="ml-1.5 font-normal text-ink-3">(produk ini biasanya {ROAST_LABEL[bean.roastLevel].toLowerCase()})</span> : null}
            </p>
            <RoastLevelPicker
              value={roastLevel}
              onChange={(v) => {
                setRoastLevel(v);
                clearField("roastLevel");
              }}
              invalid={Boolean(fields.roastLevel)}
            />
            {fields.roastLevel ? <p className="mt-1 text-xs text-danger">{fields.roastLevel}</p> : null}
          </div>

          <Field label="Berat green beans" error={fields.greenWeightGram}>
            <GramInput
              value={green}
              onChange={(v) => {
                setGreen(v);
                clearField("greenWeightGram");
              }}
              invalid={Boolean(fields.greenWeightGram)}
            />
          </Field>
          <Field label="Berat roasted beans" error={heavier ? "Harus lebih kecil dari berat green beans." : fields.roastedWeightGram}>
            <GramInput
              value={roasted}
              onChange={(v) => {
                setRoasted(v);
                clearField("roastedWeightGram");
              }}
              invalid={heavier || Boolean(fields.roastedWeightGram)}
            />
          </Field>

          <div className="col-span-2 grid grid-cols-2 gap-3 rounded-card bg-accent-soft px-4 py-3.5 text-accent-ink" aria-live="polite">
            <div>
              <p className="eyebrow !text-accent-ink/70">Weight loss</p>
              <p className="num mt-0.5 text-2xl leading-8 font-semibold">{loss !== null && !heavier ? formatPercent(loss) : "—"}</p>
            </div>
            <div className="text-right">
              <p className="eyebrow !text-accent-ink/70">Hilang</p>
              <p className="num mt-0.5 text-2xl leading-8 font-semibold">{greenG > 0 && roastedG > 0 && !heavier ? `${formatNumber(greenG - roastedG)} g` : "—"}</p>
            </div>
          </div>

          <Field
            label="Kantong dihasilkan"
            error={fields.bagsProduced ?? (overPacked ? `Melebihi berat roasted beans (${bagsN} × ${bean?.weightGram} g).` : undefined)}
            hint={
              suggested !== null
                ? `Saran ${formatNumber(suggested)} kantong @${bean?.weightGram} g, sisa ${formatNumber(roastedG - suggested * bean!.weightGram!)} g.`
                : bean && !bean.weightGram
                  ? "Berat per kantong produk ini belum diisi."
                  : undefined
            }
            className="col-span-2 sm:col-span-1"
          >
            <span className="relative block">
              <Input
                inputMode="numeric"
                value={bags}
                onChange={(e) => {
                  setBagsInput(digitsOnly(e.target.value, 10_000));
                  clearField("bagsProduced");
                }}
                placeholder="0"
                className={cn("num text-right", canUseSuggestion && "pl-24")}
                aria-invalid={overPacked || Boolean(fields.bagsProduced)}
              />
              {canUseSuggestion ? (
                <button
                  type="button"
                  onClick={() => setBagsInput(null)}
                  className="absolute inset-y-1 left-1 rounded-lg px-2.5 text-xs font-medium text-accent-ink hover:bg-accent-soft"
                >
                  Pakai saran
                </button>
              ) : null}
            </span>
          </Field>
          <Field label="Catatan" hint="Opsional." error={fields.notes} className="col-span-2 sm:col-span-1">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={255} placeholder="Mis. first crack 8.50, drop 10.30" />
          </Field>
        </div>

        {bean && !bean.trackStock && bagsN > 0 ? (
          <p className="mt-4 rounded-control bg-warn-soft px-4 py-3 text-sm text-warn">
            Stok {bean.name} tidak dilacak. Nyalakan Lacak stok di halaman Produk supaya kantongnya bisa ditambahkan.
          </p>
        ) : null}

        <FormError message={error} />

        <DialogFooter
          start={
            bean && bean.trackStock && bagsN > 0 ? (
              <p className="text-xs text-ink-3">
                Stok {bean.name}: <span className="num">{formatNumber(bean.stock)}</span> →{" "}
                <span className="num font-medium text-ink">{formatNumber(bean.stock + bagsN)}</span>
              </p>
            ) : null
          }
        >
          <Button variant="secondary" onClick={close} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" disabled={pending || heavier || overPacked} className="min-w-32">
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {pending ? "Menyimpan…" : "Simpan batch"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function GramInput({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid?: boolean }) {
  return (
    <span className="relative block">
      <Input
        inputMode="numeric"
        value={value ? formatNumber(Number(value)) : ""}
        onChange={(e) => onChange(digitsOnly(e.target.value, 1_000_000))}
        placeholder="0"
        className="num pr-8 text-right"
        aria-invalid={invalid}
      />
      <span className="num pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-3">g</span>
    </span>
  );
}
