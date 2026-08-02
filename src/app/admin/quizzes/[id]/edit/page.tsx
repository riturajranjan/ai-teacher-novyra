import { notFound } from "next/navigation";

import { getQuizById } from "@/lib/admin/quizDal";
import { listLessons } from "@/lib/admin/lessonDal";
import QuizForm from "@/components/admin/quizzes/QuizForm";

export default async function EditQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [quiz, lessons] = await Promise.all([getQuizById(id), listLessons()]);
  if (!quiz) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Edit quiz</h1>
      <QuizForm mode="edit" lessons={lessons} initial={quiz} />
    </div>
  );
}
