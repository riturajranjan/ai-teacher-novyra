"use client";

import type { QuizForPlayer } from "@/lib/quizDal";

type Question = QuizForPlayer["questions"][number];

interface QuizQuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  selectedOptionId: string | null;
  onSelect: (optionId: string) => void;
}

/** One question, single-choice options — real data only, no multi-select (the schema stores one selectedOptionId per response). */
export default function QuizQuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedOptionId,
  onSelect,
}: QuizQuestionCardProps) {
  return (
    <div className="glass-panel inner-glow rounded-2xl border border-white/5 p-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <span className="px-3 py-1 text-primary tracking-wider bg-primary/10 rounded-full border border-primary/20 uppercase text-[12px]">
          Question {questionNumber} of {totalQuestions}
        </span>
        <span className="text-mono-sm text-on-surface-variant">
          {question.marks} {question.marks === 1 ? "mark" : "marks"}
        </span>
      </div>

      <p className="font-headline-md text-headline-md text-white leading-relaxed">{question.prompt}</p>

      <div className="space-y-3">
        {question.options.map((option) => {
          const isSelected = option.id === selectedOptionId;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              className={`w-full text-left px-5 py-4 rounded-xl border transition-all font-body-md ${
                isSelected
                  ? "border-primary bg-primary/10 text-white"
                  : "border-white/10 hover:border-primary/30 text-on-surface"
              }`}>
              {option.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
