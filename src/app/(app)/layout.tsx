import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getAuthorizedMenuForGroup, getRoleCapability } from "@/lib/rbac";
import { AppShell } from "@/components/AppShell";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const menu = await getAuthorizedMenuForGroup(session.id_grup);
  const capability = getRoleCapability(session.id_grup);

  return (
    <AppShell user={session} menu={menu} capability={capability}>
      <Suspense fallback={<div className="p-8 text-xs text-slate-500">Memuat modul...</div>}>
        {children}
      </Suspense>
    </AppShell>
  );
}
