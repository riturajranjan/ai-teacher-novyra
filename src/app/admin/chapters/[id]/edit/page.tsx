import { notFound } from "next/navigation";

import { getChapterById } from "@/lib/admin/chapterDal";
import { listSubjects } from "@/lib/admin/subjectDal";
import { listBoards } from "@/lib/admin/boardDal";
import ChapterForm from "@/components/admin/chapters/ChapterForm";

export default async function EditChapterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [chapter, subjects, boards] = await Promise.all([getChapterById(id), listSubjects(), listBoards()]);
  if (!chapter) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Edit chapter</h1>
      <ChapterForm mode="edit" subjects={subjects} boards={boards} initial={chapter} />
    </div>
  );
}
