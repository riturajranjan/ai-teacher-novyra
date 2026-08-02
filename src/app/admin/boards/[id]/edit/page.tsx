import { notFound } from "next/navigation";

import { getBoardById } from "@/lib/admin/boardDal";
import BoardForm from "@/components/admin/boards/BoardForm";

export default async function EditBoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const board = await getBoardById(id);
  if (!board) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Edit board</h1>
      <BoardForm mode="edit" initial={board} />
    </div>
  );
}
