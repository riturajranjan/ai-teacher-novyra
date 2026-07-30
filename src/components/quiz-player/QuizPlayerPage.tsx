"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ChevronLeft, ChevronRight } from "lucide-react";

import { submitQuizAttempt } from "@/app/actions/quiz";
import type { QuizForPlayer } from "@/lib/quizDal";
import { buildQuizResponses } from "@/lib/quizPlayer";
import { useQuizTimer } from "@/hooks/useQuizTimer";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { MobileHeader } from "@/components/dashboard/mobile";
import BottomNavigation from "@/components/dashboard/mobile/BottomNavigation";

import QuizQuestionCard from "./QuizQuestionCard";
import QuizResultsScreen, { type QuizResult } from "./QuizResultsScreen";

interface QuizPlayerPageProps {
  quiz: QuizForPlayer;
  lessonHref: string;
  continueHref: string;
}

function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export default function QuizPlayerPage({ quiz, lessonHref, continueHref }: QuizPlayerPageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, string | null>>(new Map());
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const questionIds = useMemo(() => quiz.questions.map((question) => question.id), [quiz.questions]);
  const currentQuestion = quiz.questions[currentIndex];
  const isLastQuestion = currentIndex === quiz.questions.length - 1;

  const handleSubmit = useCallback(() => {
    setError(null);
    startTransition(async () => {
      const responses = buildQuizResponses(questionIds, answers);
      const outcome = await submitQuizAttempt({ quizId: quiz.id, responses });
      if (!outcome) return;
      if ("error" in outcome) {
        setError(outcome.error);
        return;
      }
      setResult(outcome);
    });
  }, [answers, questionIds, quiz.id]);

  const { remainingSeconds, isUntimed } = useQuizTimer(quiz.timeLimitSeconds, handleSubmit);

  const handleRetry = () => {
    setResult(null);
    setAnswers(new Map());
    setCurrentIndex(0);
    setError(null);
  };

  if (result) {
    return (
      <main className="min-h-screen bg-background p-4 lg:p-8">
        <QuizResultsScreen result={result} onRetry={handleRetry} continueHref={continueHref} />
      </main>
    );
  }

  if (quiz.questions.length === 0) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center p-8">
        <div className="glass-panel inner-glow rounded-2xl border border-white/5 p-8 text-center text-on-surface-variant">
          This quiz has no questions yet.
        </div>
      </main>
    );
  }

  const player = (
    <div className="max-w-[1000px] mx-auto space-y-6 p-4 lg:p-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Link
          href={lessonHref}
          className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors text-sm font-label-md">
          <ArrowLeft size={16} />
          Back to Lesson
        </Link>
        {!isUntimed && (
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono-sm font-bold ${
              remainingSeconds <= 30 ? "bg-red-500/10 text-red-400" : "bg-primary/10 text-primary"
            }`}>
            <Clock size={16} />
            {formatSeconds(remainingSeconds)}
          </div>
        )}
      </div>

      <QuizQuestionCard
        question={currentQuestion}
        questionNumber={currentIndex + 1}
        totalQuestions={quiz.questions.length}
        selectedOptionId={answers.get(currentQuestion.id) ?? null}
        onSelect={(optionId) => {
          setAnswers((prev) => new Map(prev).set(currentQuestion.id, optionId));
        }}
      />

      {error && (
        <p className="text-sm text-red-400 text-center" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
          disabled={currentIndex === 0}
          className="flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 hover:border-primary/30 text-on-surface font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed">
          <ChevronLeft size={16} />
          Previous
        </button>

        {isLastQuestion ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="px-6 py-3 bg-primary text-on-primary font-bold rounded-xl transition-all hover:shadow-[0_0_20px_rgba(192,193,255,0.4)] active:scale-95 disabled:opacity-50">
            {isPending ? "Submitting…" : "Submit Quiz"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCurrentIndex((index) => Math.min(quiz.questions.length - 1, index + 1))}
            className="flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 hover:border-primary/30 text-on-surface font-bold transition-all">
            Next
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="lg:hidden">
        <MobileHeader />
        {player}
        <BottomNavigation />
      </div>
      <div className="hidden lg:block">
        <DashboardLayout>{player}</DashboardLayout>
      </div>
    </>
  );
}
