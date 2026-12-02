import { AppNav } from "@/components/app-nav";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh">
      <AppNav user={user} />
      <div className="lg:pl-60">{children}</div>
    </div>
  );
}
