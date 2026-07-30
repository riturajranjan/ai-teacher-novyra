"use client";

import Link from "next/link";

import type { TopicPerformance } from "@/lib/quizScoring";

export interface QuizResult {
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  xp: number;
  previousBestScore: number | null;
  isNewBest: boolean;
  weakTopics: TopicPerformance[];
  strongTopics: TopicPerformance[];
}

interface QuizResultsScreenProps {
  result: QuizResult;
  onRetry: () => void;
  continueHref: string;
}

/** Real score/xp/topic breakdown only — weak/strong topics render nothing when no question in this quiz was tagged, rather than fabricating a topic. */
export default function QuizResultsScreen({ result, onRetry, continueHref }: QuizResultsScreenProps) {
  const unanswered = result.totalQuestions - result.correctAnswers;

  return (
    <div className="glass-panel inner-glow rounded-2xl border border-white/5 p-8 space-y-8 max-w-[1000px] mx-auto">
      <div className="text-center space-y-2">
        <p className="text-mono-sm text-on-surface-variant uppercase tracking-wide">Quiz Complete</p>
        <p className="font-headline-lg text-headline-lg text-white">{result.score}%</p>
        {result.isNewBest && result.previousBestScore !== null && (
          <p className="text-primary font-bold text-sm">New personal best! (previous: {result.previousBestScore}%)</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-4 rounded-xl bg-surface-container-highest">
          <p className="text-2xl font-bold text-primary">{result.correctAnswers}</p>
          <p className="text-xs text-on-surface-variant uppercase tracking-wide mt-1">Correct</p>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-highest">
          <p className="text-2xl font-bold text-on-surface">{unanswered}</p>
          <p className="text-xs text-on-surface-variant uppercase tracking-wide mt-1">Incorrect / Unanswered</p>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-highest">
          <p className="text-2xl font-bold text-tertiary">+{result.xp}</p>
          <p className="text-xs text-on-surface-variant uppercase tracking-wide mt-1">XP Earned</p>
        </div>
      </div>

      {(result.strongTopics.length > 0 || result.weakTopics.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {result.strongTopics.length > 0 && (
            <div>
              <p className="text-xs font-bold text-primary uppercase tracking-wide mb-2">Strong Topics</p>
              <div className="space-y-2">
                {result.strongTopics.map((topic) => (
                  <div key={topic.topic} className="flex items-center justify-between px-4 py-2 rounded-lg bg-primary/5">
                    <span className="text-on-surface text-sm">{topic.topic}</span>
                    <span className="text-primary text-sm font-bold">{topic.percent}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {result.weakTopics.length > 0 && (
            <div>
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wide mb-2">Weak Topics</p>
              <div className="space-y-2">
                {result.weakTopics.map((topic) => (
                  <div
                    key={topic.topic}
                    className="flex items-center justify-between px-4 py-2 rounded-lg bg-surface-container-highest">
                    <span className="text-on-surface text-sm">{topic.topic}</span>
                    <span className="text-on-surface-variant text-sm font-bold">{topic.percent}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-center gap-4 pt-4 border-t border-white/5">
        <button
          type="button"
          onClick={onRetry}
          className="px-6 py-3 rounded-xl border border-white/10 hover:border-primary/30 text-on-surface font-bold transition-all">
          Retry Quiz
        </button>
        <Link
          href={continueHref}
          className="px-6 py-3 bg-primary text-on-primary font-bold rounded-xl transition-all hover:shadow-[0_0_20px_rgba(192,193,255,0.4)] active:scale-95">
          Continue Learning
        </Link>
      </div>
    </div>
  );
}
