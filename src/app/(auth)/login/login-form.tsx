"use client";

import { useActionState, useRef } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { login, type LoginState } from "./actions";

const DEMO = [
  { role: "Admin", username: "admin", password: "laris123", note: "Semua menu" },
  { role: "Kasir", username: "kasir", password: "laris123", note: "Kasir dan transaksi" },
];

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const form = useRef<HTMLFormElement>(null);

  // Mengisi kolom dengan akun demo lalu langsung masuk.
  function fill(username: string, password: string) {
    const f = form.current;
    if (!f) return;
    (f.elements.namedItem("username") as HTMLInputElement).value = username;
    (f.elements.namedItem("password") as HTMLInputElement).value = password;
    f.requestSubmit();
  }

  return (
    <div>
      <form ref={form} action={action} className="space-y-4">
        <Field label="Nama pengguna">
          <Input name="username" autoComplete="username" autoCapitalize="none" defaultValue={state.username} required autoFocus className="h-12" />
        </Field>
        <Field label="Kata sandi">
          <Input name="password" type="password" autoComplete="current-password" required className="h-12" />
        </Field>
        {state.error ? (
          <p role="alert" className="rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <Button type="submit" variant="accent" size="lg" disabled={pending} className="w-full">
          {pending ? <LoaderCircle className="size-4.5 animate-spin" /> : null}
          {pending ? "Memeriksa…" : "Masuk"}
        </Button>
      </form>

      <div className="mt-8">
        <p className="eyebrow mb-2">Akun demo, ketuk untuk langsung masuk</p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO.map((d) => (
            <button
              key={d.username}
              type="button"
              disabled={pending}
              onClick={() => fill(d.username, d.password)}
              className="rounded-control border border-line bg-canvas p-3 text-left transition-colors hover:border-accent hover:bg-accent-soft disabled:opacity-50"
            >
              <span className="block text-sm font-semibold">{d.role}</span>
              <span className="num mt-0.5 block text-xs text-ink-3">
                {d.username} / {d.password}
              </span>
              <span className="mt-1.5 block text-xs text-ink-3">{d.note}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
