import { requireSuperAdmin } from "@/lib/rbac";
import { listUsers } from "@/lib/admin/userDal";
import RoleSelect from "@/components/admin/users/RoleSelect";

export default async function AdminUsersPage() {
  await requireSuperAdmin();
  const users = await listUsers();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Users</h1>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-border">
                <td className="px-4 py-2">{user.name ?? "—"}</td>
                <td className="px-4 py-2">{user.email}</td>
                <td className="px-4 py-2">
                  <RoleSelect userId={user.id} role={user.role} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
