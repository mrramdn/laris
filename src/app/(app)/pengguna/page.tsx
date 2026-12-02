import type { Metadata } from "next";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { Page } from "@/components/page";
import { UsersView, type UserRow } from "./users-view";

export const metadata: Metadata = { title: "Pengguna" };

export default async function PenggunaPage() {
  const me = await requireAdmin();
  // Kolom dipilih satu per satu: hash kata sandi tidak pernah ikut ke browser.
  const rows: UserRow[] = await db
    .select({ id: users.id, name: users.name, username: users.username, role: users.role, active: users.active, createdAt: users.createdAt })
    .from(users)
    .orderBy(desc(users.active), asc(users.role), asc(users.name));

  return (
    <Page>
      <UsersView users={rows} meId={me.id} />
    </Page>
  );
}
