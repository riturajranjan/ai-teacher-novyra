import { listLessons } from "@/lib/admin/lessonDal";
import QuizForm from "@/components/admin/quizzes/QuizForm";

export default async function NewQuizPage() {
  const lessons = await listLessons();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">New quiz</h1>
      <QuizForm mode="create" lessons={lessons} />
    </div>
  );
}
