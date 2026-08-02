import Link from "next/link";

import { listQuizzes } from "@/lib/admin/quizDal";
import { deleteQuizAction, setQuizStatusAction } from "@/app/actions/admin/quiz";
import { Button } from "@/components/ui/button";
import DeleteButton from "@/components/admin/DeleteButton";
import PublishToggle from "@/components/admin/PublishToggle";
import StatusBadge from "@/components/admin/StatusBadge";

export default async function AdminQuizzesPage() {
  const quizzes = await listQuizzes();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Quizzes</h1>
        <Button render={<Link href="/admin/quizzes/new" />}>New quiz</Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Lesson</th>
              <th className="px-4 py-2">Questions</th>
              <th className="px-4 py-2">Attempts</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {quizzes.map((quiz) => (
              <tr key={quiz.id} className="border-t border-border">
                <td className="px-4 py-2">{quiz.title}</td>
                <td className="px-4 py-2">{quiz.lesson.title}</td>
                <td className="px-4 py-2">{quiz._count.questions}</td>
                <td className="px-4 py-2">{quiz._count.attempts}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={quiz.status} />
                </td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <PublishToggle status={quiz.status} action={setQuizStatusAction.bind(null, quiz.id)} />
                    <Button variant="outline" size="sm" render={<Link href={`/admin/quizzes/${quiz.id}/edit`} />}>
                      Edit
                    </Button>
                    <DeleteButton
                      action={deleteQuizAction.bind(null, quiz.id)}
                      confirmMessage={`Delete quiz "${quiz.title}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {quizzes.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No quizzes yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
