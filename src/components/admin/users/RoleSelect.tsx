"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";

import { Select } from "@/components/admin/Field";
import { updateUserRoleAction } from "@/app/actions/admin/user";

export default function RoleSelect({ userId, role }: { userId: string; role: Role }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextRole = e.target.value as Role;
    setError(null);

    startTransition(async () => {
      const result = await updateUserRoleAction({ userId, role: nextRole });
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <Select value={role} onChange={handleChange} disabled={isPending} className="w-40">
        <option value="STUDENT">Student</option>
        <option value="CONTENT_ADMIN">Content Admin</option>
        <option value="SUPER_ADMIN">Super Admin</option>
      </Select>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
