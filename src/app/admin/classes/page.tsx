import Link from "next/link";

import { listClasses } from "@/lib/admin/classDal";
import { deleteClassAction } from "@/app/actions/admin/class";
import { Button } from "@/components/ui/button";
import DeleteButton from "@/components/admin/DeleteButton";

export default async function AdminClassesPage() {
  const classes = await listClasses();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Classes</h1>
        <Button render={<Link href="/admin/classes/new" />}>New class</Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2">ID</th>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Version</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {classes.map((schoolClass) => (
              <tr key={schoolClass.id} className="border-t border-border">
                <td className="px-4 py-2 font-mono text-xs">{schoolClass.id}</td>
                <td className="px-4 py-2">{schoolClass.title}</td>
                <td className="px-4 py-2">v{schoolClass.version}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      render={<Link href={`/admin/classes/${schoolClass.id}/edit`} />}
                    >
                      Edit
                    </Button>
                    <DeleteButton
                      action={deleteClassAction.bind(null, schoolClass.id)}
                      confirmMessage={`Delete class "${schoolClass.title}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {classes.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No classes yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
