import { notFound } from "next/navigation";

import { getSubjectById } from "@/lib/admin/subjectDal";
import { subjectIdParamSchema } from "@/lib/validation/admin/subject";
import SubjectForm from "@/components/admin/subjects/SubjectForm";

export default async function EditSubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsedId = subjectIdParamSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const subject = await getSubjectById(parsedId.data);
  if (!subject) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Edit subject</h1>
      <SubjectForm mode="edit" initial={subject} />
    </div>
  );
}
