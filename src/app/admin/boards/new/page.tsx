import BoardForm from "@/components/admin/boards/BoardForm";

export default function NewBoardPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">New board</h1>
      <BoardForm mode="create" />
    </div>
  );
}
