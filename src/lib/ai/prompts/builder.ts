import type { ConversationContext } from "../types";
import { buildSystemPrompt } from "./system";

export { buildSystemPrompt };

/**
 * This is the PromptBuilder: the only place prompt text is written. React
 * components and the API route never construct prompt strings themselves —
 * they call buildFullSystemPrompt and pass the user's own message through
 * unmodified as the "User Question" turn (a separate chat message, never
 * folded into the system prompt string).
 */

export function buildStudentContextSection(context: ConversationContext): string {
  const { quizPerformance, learningStyles, goals, studyProgress } = context;
  const lines = [
    `Board: ${context.board.title}`,
    `Class: ${context.schoolClass.title}`,
    `Subject: ${context.subject.title}`,
  ];

  lines.push(
    learningStyles.length > 0
      ? `Preferred learning style: ${learningStyles.map((style) => style.title).join(", ")}.`
      : "The student hasn't set a preferred learning style.",
  );

  if (goals.dailyGoal) lines.push(`Daily study goal: ${goals.dailyGoal.title} (${goals.dailyGoal.duration}).`);
  if (goals.targetScore) lines.push(`Target score: ${goals.targetScore.title} (${goals.targetScore.score}).`);

  lines.push(
    studyProgress.lessonCount > 0
      ? `Subject progress: ${studyProgress.completedLessonCount}/${studyProgress.lessonCount} lessons complete (${studyProgress.subjectProgressPercent}%), ${studyProgress.studyMinutes} minutes studied total.`
      : "The student hasn't started any lessons in this subject yet.",
  );

  lines.push(
    quizPerformance.attemptCount > 0
      ? `Quiz attempts on this lesson: ${quizPerformance.attemptCount}, average score: ${quizPerformance.averageScore}%.`
      : "The student hasn't attempted any quizzes on this lesson yet.",
  );

  if (quizPerformance.weakTopics.length > 0) {
    lines.push(
      `Weak topics: ${quizPerformance.weakTopics.map((topic) => `${topic.topic} (${topic.percent}%)`).join(", ")}.`,
    );
  }
  if (quizPerformance.strongTopics.length > 0) {
    lines.push(
      `Strong topics: ${quizPerformance.strongTopics.map((topic) => `${topic.topic} (${topic.percent}%)`).join(", ")}.`,
    );
  }

  return `Student Context:\n${lines.join("\n")}`;
}

export function buildLessonContextSection(context: ConversationContext): string {
  const { chapter, lesson } = context;
  const lines = [
    `Chapter: ${chapter.title} — ${chapter.description}`,
    `Lesson: ${lesson.title}`,
    `Summary: ${lesson.summary}`,
  ];

  if (lesson.content) lines.push(`Content: ${lesson.content}`);
  if (lesson.analogy) lines.push(`Analogy: ${lesson.analogy}`);
  if (lesson.formula) lines.push(`Formula: ${lesson.formula}`);
  if (lesson.aiTeacherIntro) lines.push(`Suggested intro: ${lesson.aiTeacherIntro}`);

  return `Lesson Context:\n${lines.join("\n")}`;
}

/** System Prompt + Student Context + Lesson Context, joined — the User Question is a separate message turn, never folded into this string. */
export function buildFullSystemPrompt(context: ConversationContext): string {
  return [buildSystemPrompt(), buildStudentContextSection(context), buildLessonContextSection(context)].join("\n\n");
}
