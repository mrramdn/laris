"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { Check, LoaderCircle, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { CategoryIcon } from "@/components/category-icon";
import { DialogFooter, FormError } from "@/components/form-parts";
import { cn } from "@/lib/cn";
import { deleteCategory, saveCategory } from "./actions";
import { KIND_HINT, KIND_LABEL, KIND_TONE, type CategoryKind } from "./kinds";

export type CategoryRow = { id: number; name: string; kind: CategoryKind; total: number; active: number };

const KINDS: CategoryKind[] = ["minuman", "biji", "lainnya"];

export function CategoriesView({ categories, tabs }: { categories: CategoryRow[]; tabs: ReactNode }) {
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);

  return (
    <>
      <PageHeader
        title="Produk"
        description="Kategori mengelompokkan produk di layar kasir. Jenisnya menentukan atribut yang diisi."
        action={
          <Button onClick={() => setEditing("new")}>
            <Plus className="size-4" strokeWidth={2.2} />
            Tambah kategori
          </Button>
        }
      />
      {tabs}

      <Card>
        <CardHeader title="Kategori" hint="Kategori yang masih punya produk tidak bisa dihapus." />
        {categories.length === 0 ? (
          <EmptyState
            icon={<Tags className="size-5" strokeWidth={1.9} />}
            title="Belum ada kategori"
            description="Mulai dengan kategori seperti Espresso, Manual Brew atau Biji Kopi."
            action={
              <Button onClick={() => setEditing("new")}>
                <Plus className="size-4" strokeWidth={2.2} />
                Tambah kategori
              </Button>
            }
          />
        ) : (
          <Table className="!min-w-[560px]">
            <thead>
              <tr>
                <Th>Nama</Th>
                <Th>Jenis</Th>
                <Th className="text-right">Produk</Th>
                <Th className="w-0">
                  <span className="sr-only">Aksi</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <button type="button" onClick={() => setEditing(c)} className="group flex items-center gap-3 text-left">
                      <CategoryIcon category={c} size="sm" />
                      <span className="font-medium group-hover:text-accent-ink">{c.name}</span>
                    </button>
                  </Td>
                  <Td>
                    <Badge tone={KIND_TONE[c.kind]}>{KIND_LABEL[c.kind]}</Badge>
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    {c.total > 0 ? (
                      <Link href={`/produk?kategori=${c.id}`} className="group inline-flex items-baseline gap-1.5">
                        <span className="num font-medium group-hover:underline">{c.total}</span>
                        {c.total !== c.active ? <span className="text-xs text-ink-3">{c.total - c.active} nonaktif</span> : null}
                      </Link>
                    ) : (
                      <span className="num text-ink-4">0</span>
                    )}
                  </Td>
                  <Td className="!py-2 pr-3">
                    <div className="flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => setEditing(c)}
                        aria-label={`Ubah ${c.name}`}
                        title="Ubah"
                        className="flex size-9 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-sunken hover:text-ink"
                      >
                        <Pencil className="size-4" strokeWidth={1.9} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(c)}
                        disabled={c.total > 0}
                        aria-label={`Hapus ${c.name}`}
                        title={c.total > 0 ? `Masih dipakai ${c.total} produk` : "Hapus"}
                        className="flex size-9 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink-3"
                      >
                        <Trash2 className="size-4" strokeWidth={1.9} />
                      </button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <CategoryDialog
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        open={editing !== null}
        category={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />
      <DeleteDialog key={deleting?.id ?? "none"} category={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}

function CategoryDialog({ open, category, onClose }: { open: boolean; category: CategoryRow | null; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? "minuman");
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const kindChanged = category !== null && category.total > 0 && kind !== category.kind;

  function close() {
    if (!pending) onClose();
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await saveCategory({ id: category?.id, name, kind });
      if (result.ok) onClose();
      else {
        setError(result.error);
        setNameError(result.fields?.name);
      }
    });
  }

  return (
    <Dialog open={open} onClose={close} title={category ? "Ubah kategori" : "Tambah kategori"}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending) submit();
        }}
        noValidate
      >
        <Field label="Nama" error={nameError}>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(undefined);
            }}
            maxLength={60}
            autoFocus
            placeholder="Mis. Manual Brew"
            aria-invalid={Boolean(nameError)}
          />
        </Field>

        <fieldset className="mt-4">
          <legend className="mb-1.5 text-[13px] font-medium text-ink-2">Jenis</legend>
          <div className="space-y-2" role="radiogroup" aria-label="Jenis kategori">
            {KINDS.map((k) => {
              const on = kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setKind(k)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-control border px-3.5 py-3 text-left transition-colors",
                    on ? "border-accent bg-accent-soft" : "border-line-strong hover:border-ink-3",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      on ? "border-accent bg-accent text-white" : "border-line-strong bg-surface",
                    )}
                  >
                    {on ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className={cn("block text-sm font-medium", on && "text-accent-ink")}>{KIND_LABEL[k]}</span>
                    <span className="mt-0.5 block text-xs leading-4 text-ink-3">{KIND_HINT[k]}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {kindChanged ? (
          <p className="mt-3 rounded-control bg-warn-soft px-3.5 py-2.5 text-xs leading-4 text-warn">
            {category.total} produk di kategori ini ikut berubah jenis. Data yang sudah terisi tidak dihapus.
          </p>
        ) : null}

        <FormError message={error} />

        <DialogFooter>
          <Button variant="secondary" onClick={close} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" disabled={pending} className="min-w-28">
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ category, onClose }: { category: CategoryRow | null; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    if (!pending) onClose();
  }

  function confirm() {
    if (!category) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  return (
    <Dialog open={category !== null} onClose={close} title="Hapus kategori?" description={category ? `${category.name} akan dihapus. Tindakan ini tidak bisa dibatalkan.` : undefined}>
      <FormError message={error} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="secondary" size="lg" onClick={close} disabled={pending}>
          Batal
        </Button>
        <Button variant="danger" size="lg" onClick={confirm} disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" strokeWidth={1.9} />}
          Hapus
        </Button>
      </div>
    </Dialog>
  );
}
