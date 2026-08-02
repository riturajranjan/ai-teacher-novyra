import ClassForm from "@/components/admin/classes/ClassForm";

export default function NewClassPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">New class</h1>
      <ClassForm mode="create" />
    </div>
  );
}
