import { notFound } from "next/navigation";

import { getClassById } from "@/lib/admin/classDal";
import { classIdParamSchema } from "@/lib/validation/admin/class";
import ClassForm from "@/components/admin/classes/ClassForm";

export default async function EditClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsedId = classIdParamSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const schoolClass = await getClassById(parsedId.data);
  if (!schoolClass) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Edit class</h1>
      <ClassForm mode="edit" initial={schoolClass} />
    </div>
  );
}
