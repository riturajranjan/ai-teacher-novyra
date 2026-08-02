import type { ReactNode } from "react";

import { requireAdmin } from "@/lib/rbac";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-7xl gap-6 p-6">
        <aside className="w-56 shrink-0">
          <div className="mb-6 px-3">
            <p className="text-sm font-bold">Novyra CMS</p>
            <p className="text-xs text-muted-foreground">{admin.name ?? admin.email}</p>
          </div>
          <AdminNav role={admin.role} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
