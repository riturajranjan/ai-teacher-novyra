import { prisma } from "@/lib/prisma";

async function getCounts() {
  const [boards, classes, subjects, chapters, lessons, quizzes, flashcards, media, draftLessons, draftQuizzes] =
    await Promise.all([
      prisma.board.count(),
      prisma.schoolClass.count(),
      prisma.subject.count(),
      prisma.chapter.count(),
      prisma.lesson.count(),
      prisma.quiz.count(),
      prisma.flashcard.count(),
      prisma.media.count(),
      prisma.lesson.count({ where: { status: "PLACEHOLDER" } }),
      prisma.quiz.count({ where: { status: "PLACEHOLDER" } }),
    ]);

  return { boards, classes, subjects, chapters, lessons, quizzes, flashcards, media, draftLessons, draftQuizzes };
}

export default async function AdminDashboardPage() {
  const counts = await getCounts();

  const cards = [
    { label: "Boards", value: counts.boards },
    { label: "Classes", value: counts.classes },
    { label: "Subjects", value: counts.subjects },
    { label: "Chapters", value: counts.chapters },
    { label: "Lessons", value: counts.lessons },
    { label: "Quizzes", value: counts.quizzes },
    { label: "Flashcards", value: counts.flashcards },
    { label: "Media assets", value: counts.media },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Content overview</h1>
        <p className="text-sm text-muted-foreground">
          {counts.draftLessons} draft lesson(s), {counts.draftQuizzes} draft quiz(zes) awaiting publish.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
