import { listSubjects } from "@/lib/admin/subjectDal";
import { listBoards } from "@/lib/admin/boardDal";
import ChapterForm from "@/components/admin/chapters/ChapterForm";

export default async function NewChapterPage() {
  const [subjects, boards] = await Promise.all([listSubjects(), listBoards()]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">New chapter</h1>
      <ChapterForm mode="create" subjects={subjects} boards={boards} />
    </div>
  );
}
