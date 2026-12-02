"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, LoaderCircle, Pencil, Power, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { Segmented } from "@/components/segmented";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { createUser, resetPassword, setUserActive, updateUser, type UserActionResult } from "./actions";

type Role = "admin" | "kasir";
export type UserRow = { id: number; name: string; username: string; role: Role; active: boolean; createdAt: Date };

const ROLE_OPTIONS = [
  { value: "kasir", label: "Kasir" },
  { value: "admin", label: "Admin" },
] as const;

const ROLE_HINT: Record<Role, string> = {
  kasir: "Membuka Kasir dan Transaksi.",
  admin: "Semua menu, termasuk pembatalan transaksi dan pengguna.",
};

type Panel = { kind: "add" } | { kind: "edit" | "password" | "deactivate"; user: UserRow } | null;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export function UsersView({ users, meId }: { users: UserRow[]; meId: number }) {
  const [panel, setPanel] = useState<Panel>(null);
  const activeAdmins = users.filter((u) => u.role === "admin" && u.active).length;
  const activeCount = users.filter((u) => u.active).length;
  // Alasan sebuah tombol dinonaktifkan; server tetap memeriksa ulang aturan yang sama.
  const lockReason = (u: UserRow) =>
    u.id === meId ? "Akun Anda sendiri" : u.role === "admin" && u.active && activeAdmins <= 1 ? "Admin aktif terakhir" : null;

  return (
    <>
      <PageHeader
        title="Pengguna"
        description={`${activeCount} akun aktif, ${activeAdmins} di antaranya admin. Kasir hanya membuka Kasir dan Transaksi.`}
        action={
          <Button onClick={() => setPanel({ kind: "add" })}>
            <UserPlus className="size-4" strokeWidth={1.9} />
            Tambah pengguna
          </Button>
        }
      />

      <Card>
        {users.length === 0 ? (
          <EmptyState icon={<Users className="size-5" />} title="Belum ada pengguna" />
        ) : (
          <Table className="min-w-[760px]">
            <thead>
              <tr>
                <Th>Nama</Th>
                <Th>Nama pengguna</Th>
                <Th>Peran</Th>
                <Th>Status</Th>
                <Th>Dibuat</Th>
                <Th className="text-right">
                  <span className="sr-only">Aksi</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const locked = lockReason(u);
                return (
                  <Tr key={u.id} className={cn(!u.active && "text-ink-3")}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                            u.active ? "bg-accent-soft text-accent-ink" : "bg-sunken text-ink-3",
                          )}
                          aria-hidden
                        >
                          {initials(u.name)}
                        </span>
                        <span className={cn("font-medium", u.active && "text-ink")}>{u.name}</span>
                        {u.id === meId ? <Badge tone="info">Anda</Badge> : null}
                      </div>
                    </Td>
                    <Td className="text-ink-2">{u.username}</Td>
                    <Td>
                      <Badge tone={u.role === "admin" ? "accent" : "neutral"}>{u.role === "admin" ? "Admin" : "Kasir"}</Badge>
                    </Td>
                    <Td>{u.active ? <Badge tone="ok">Aktif</Badge> : <Badge tone="neutral">Nonaktif</Badge>}</Td>
                    <Td className="num whitespace-nowrap text-ink-2">{formatDate(u.createdAt)}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <IconButton label={`Ubah ${u.name}`} onClick={() => setPanel({ kind: "edit", user: u })}>
                          <Pencil className="size-4" strokeWidth={1.9} />
                        </IconButton>
                        <IconButton label={`Atur ulang kata sandi ${u.name}`} onClick={() => setPanel({ kind: "password", user: u })}>
                          <KeyRound className="size-4" strokeWidth={1.9} />
                        </IconButton>
                        {u.active ? (
                          <IconButton
                            label={locked ? `Tidak bisa dinonaktifkan: ${locked.toLowerCase()}` : `Nonaktifkan ${u.name}`}
                            onClick={() => setPanel({ kind: "deactivate", user: u })}
                            disabled={locked !== null}
                            danger
                          >
                            <Power className="size-4" strokeWidth={1.9} />
                          </IconButton>
                        ) : (
                          <ActivateButton user={u} />
                        )}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <AddUserDialog open={panel?.kind === "add"} onClose={() => setPanel(null)} />
      {panel?.kind === "edit" ? (
        <EditUserDialog key={panel.user.id} user={panel.user} lockedRole={lockReason(panel.user)} onClose={() => setPanel(null)} />
      ) : null}
      {panel?.kind === "password" ? (
        <PasswordDialog key={panel.user.id} user={panel.user} isMe={panel.user.id === meId} onClose={() => setPanel(null)} />
      ) : null}
      {panel?.kind === "deactivate" ? <DeactivateDialog key={panel.user.id} user={panel.user} onClose={() => setPanel(null)} /> : null}
    </>
  );
}

function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-9 items-center justify-center rounded-control text-ink-3 transition-colors disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink-3",
        danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-sunken hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/** Menjalankan action lalu memuat ulang data halaman; galat ditampilkan di dialog yang memanggilnya. */
function useUserAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<UserActionResult | null>(null);

  function run(action: () => Promise<UserActionResult>, onDone: () => void) {
    setResult(null);
    startTransition(async () => {
      const r = await action();
      setResult(r);
      if (r.ok) {
        onDone();
        router.refresh();
      }
    });
  }
  const error = result && !result.ok ? result : null;
  return { pending, run, error };
}

function ActivateButton({ user }: { user: UserRow }) {
  const { pending, run, error } = useUserAction();
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={pending}
      title={error?.error}
      onClick={() => run(() => setUserActive({ id: user.id, active: true }), () => {})}
      className="ml-1"
    >
      {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
      {error ? "Gagal, coba lagi" : "Aktifkan"}
    </Button>
  );
}

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-control bg-danger-soft px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}

function DialogActions({ onCancel, pending, submitLabel, pendingLabel, danger, disabled }: { onCancel: () => void; pending: boolean; submitLabel: string; pendingLabel: string; danger?: boolean; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2 pt-1">
      <Button variant="secondary" size="lg" onClick={onCancel} disabled={pending}>
        Batal
      </Button>
      <Button type="submit" variant={danger ? "danger" : "primary"} size="lg" disabled={pending || disabled}>
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
        {pending ? pendingLabel : submitLabel}
      </Button>
    </div>
  );
}

function PasswordInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <Input
        type={shown ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        required
        autoFocus={autoFocus}
        className="pr-11"
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink"
      >
        {shown ? <EyeOff className="size-4" strokeWidth={1.9} /> : <Eye className="size-4" strokeWidth={1.9} />}
      </button>
    </span>
  );
}

function RoleField({ value, onChange, lockedReason }: { value: Role; onChange: (r: Role) => void; lockedReason?: string | null }) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">Peran</span>
      {lockedReason ? (
        <p className="rounded-control bg-sunken px-3 py-2.5 text-sm text-ink-2">
          {value === "admin" ? "Admin" : "Kasir"}
          <span className="block text-xs text-ink-3">
            {lockedReason === "Akun Anda sendiri"
              ? "Anda tidak bisa menurunkan peran akun sendiri."
              : "Ini admin aktif terakhir. Jadikan pengguna lain admin lebih dulu."}
          </span>
        </p>
      ) : (
        <>
          <Segmented label="Peran" value={value} onChange={onChange} options={ROLE_OPTIONS} className="w-full" />
          <span className="mt-1 block text-xs text-ink-3">{ROLE_HINT[value]}</span>
        </>
      )}
    </div>
  );
}

function AddUserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pending, run, error } = useUserAction();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<Role>("kasir");
  const [password, setPassword] = useState("");

  function close() {
    if (pending) return;
    setName("");
    setUsername("");
    setRole("kasir");
    setPassword("");
    onClose();
  }

  const fieldError = (f: string) => (error?.field === f ? error.error : undefined);

  return (
    <Dialog open={open} onClose={close} title="Tambah pengguna" description="Berikan nama pengguna dan kata sandi ini kepada orangnya.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createUser({ name, username, role, password }), close);
        }}
        className="space-y-4"
      >
        <Field label="Nama" error={fieldError("name")}>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoFocus placeholder="Mis. Nadia Putri" />
        </Field>
        <Field label="Nama pengguna" hint="3–40 karakter: huruf kecil, angka, titik, garis bawah atau tanda hubung." error={fieldError("username")}>
          <Input
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
            minLength={3}
            maxLength={40}
            pattern="[a-z0-9._\-]+"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            required
            placeholder="mis. nadia"
          />
        </Field>
        <RoleField value={role} onChange={setRole} />
        <Field label="Kata sandi" hint="Minimal 8 karakter." error={fieldError("password")}>
          <PasswordInput value={password} onChange={setPassword} />
        </Field>
        <ErrorNote message={error && !error.field ? error.error : undefined} />
        <DialogActions onCancel={close} pending={pending} submitLabel="Simpan pengguna" pendingLabel="Menyimpan…" />
      </form>
    </Dialog>
  );
}

function EditUserDialog({ user, lockedRole, onClose }: { user: UserRow; lockedRole: string | null; onClose: () => void }) {
  const { pending, run, error } = useUserAction();
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState<Role>(user.role);
  // Kasir boleh dijadikan admin kapan saja; yang dijaga hanya penurunan admin.
  const roleLock = user.role === "admin" ? lockedRole : null;
  const close = () => !pending && onClose();

  return (
    <Dialog open onClose={close} title="Ubah pengguna" description={`@${user.username}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => updateUser({ id: user.id, name, role }), onClose);
        }}
        className="space-y-4"
      >
        <Field label="Nama" error={error?.field === "name" ? error.error : undefined}>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoFocus />
        </Field>
        <RoleField value={role} onChange={setRole} lockedReason={roleLock} />
        <ErrorNote message={error && error.field !== "name" ? error.error : undefined} />
        <DialogActions onCancel={close} pending={pending} submitLabel="Simpan perubahan" pendingLabel="Menyimpan…" />
      </form>
    </Dialog>
  );
}

function PasswordDialog({ user, isMe, onClose }: { user: UserRow; isMe: boolean; onClose: () => void }) {
  const { pending, run, error } = useUserAction();
  const [password, setPassword] = useState("");
  const close = () => !pending && onClose();

  return (
    <Dialog open onClose={close} title="Atur ulang kata sandi" description={`${user.name} · @${user.username}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => resetPassword({ id: user.id, password }), onClose);
        }}
        className="space-y-4"
      >
        <Field label="Kata sandi baru" hint="Minimal 8 karakter." error={error?.field === "password" ? error.error : undefined}>
          <PasswordInput value={password} onChange={setPassword} autoFocus />
        </Field>
        <p className="rounded-control bg-sunken px-4 py-3 text-sm leading-relaxed text-ink-2">
          {isMe
            ? "Anda akan keluar dari semua perangkat, termasuk yang ini, lalu masuk lagi dengan kata sandi baru."
            : `${user.name} akan keluar dari semua perangkat dan perlu masuk lagi dengan kata sandi baru.`}
        </p>
        <ErrorNote message={error && error.field !== "password" ? error.error : undefined} />
        <DialogActions onCancel={close} pending={pending} submitLabel="Simpan sandi" pendingLabel="Menyimpan…" disabled={password.length < 8} />
      </form>
    </Dialog>
  );
}

function DeactivateDialog({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const { pending, run, error } = useUserAction();
  const close = () => !pending && onClose();

  return (
    <Dialog open onClose={close} title={`Nonaktifkan ${user.name}?`} description={`@${user.username}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => setUserActive({ id: user.id, active: false }), onClose);
        }}
        className="space-y-4"
      >
        <p className="text-sm leading-relaxed text-ink-2">
          {user.name} langsung keluar dari semua perangkat dan tidak bisa masuk sampai diaktifkan lagi. Riwayat transaksinya tetap tersimpan.
        </p>
        <ErrorNote message={error?.error} />
        <DialogActions onCancel={close} pending={pending} submitLabel="Nonaktifkan" pendingLabel="Memproses…" danger />
      </form>
    </Dialog>
  );
}
