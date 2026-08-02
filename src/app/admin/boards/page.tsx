import Link from "next/link";

import { listBoards } from "@/lib/admin/boardDal";
import { deleteBoardAction } from "@/app/actions/admin/board";
import { Button } from "@/components/ui/button";
import DeleteButton from "@/components/admin/DeleteButton";

export default async function AdminBoardsPage() {
  const boards = await listBoards();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Boards</h1>
        <Button render={<Link href="/admin/boards/new" />}>New board</Button>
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
            {boards.map((board) => (
              <tr key={board.id} className="border-t border-border">
                <td className="px-4 py-2 font-mono text-xs">{board.id}</td>
                <td className="px-4 py-2">{board.title}</td>
                <td className="px-4 py-2">v{board.version}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="outline" size="sm" render={<Link href={`/admin/boards/${board.id}/edit`} />}>
                      Edit
                    </Button>
                    <DeleteButton
                      action={deleteBoardAction.bind(null, board.id)}
                      confirmMessage={`Delete board "${board.title}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {boards.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No boards yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
