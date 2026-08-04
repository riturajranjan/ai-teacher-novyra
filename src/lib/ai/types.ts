import type { TopicPerformance } from "@/lib/quizScoring";

/**
 * Provider-agnostic chat contract. Every concrete provider (Anthropic today;
 * OpenAI/Gemini stubbed for later) implements the same AIProvider interface,
 * so nothing above the providers/ layer — ChatService, the API route, React
 * components — ever branches on which provider is active.
 */

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

/** One unit of a streamed reply. "error" is terminal — callers stop reading after it. `usage` on "done" is provider-reported and optional — omitted entirely when a provider (mock, stubs) has no real token count to report, never fabricated. */
export type AIStreamChunk =
  | { type: "text"; text: string }
  | { type: "done"; usage?: TokenUsage; provider?: string; model?: string }
  | { type: "error"; error: string };

export interface StreamChatParams {
  systemPrompt: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  streamChat(params: StreamChatParams): AsyncIterable<AIStreamChunk>;
}

export type AIProviderName = "anthropic" | "openai" | "gemini" | "mock";

export interface QuizPerformanceContext {
  attemptCount: number;
  averageScore: number | null;
  weakTopics: TopicPerformance[];
  strongTopics: TopicPerformance[];
}

/** The student's own onboarding-selected learning goal — real DailyGoal/TargetScore rows, never inferred. */
export interface GoalsContext {
  dailyGoal: { id: string; title: string; duration: string } | null;
  targetScore: { id: number; title: string; score: string } | null;
}

/** Real progress in this lesson's subject — reuses the same computeSubjectProgress/getSubjectDetailStats numbers shown on the Dashboard and Subject page, never a separate recomputation. */
export interface StudyProgressContext {
  subjectProgressPercent: number;
  completedLessonCount: number;
  lessonCount: number;
  studyMinutes: number;
}

/**
 * The ContextBuilder's output: everything the PromptBuilder needs to write a
 * grounded system prompt, and nothing an LLM should ever be allowed to
 * fabricate on its own (student identity, lesson content, quiz history).
 */
export interface ConversationContext {
  board: { id: string; title: string };
  schoolClass: { id: number; title: string };
  subject: { id: number; title: string };
  chapter: { id: string; title: string; description: string };
  lesson: {
    id: string;
    title: string;
    summary: string;
    content: string | null;
    analogy: string | null;
    formula: string | null;
    aiTeacherIntro: string | null;
  };
  quizPerformance: QuizPerformanceContext;
  /** The student's selected learning styles from onboarding (e.g. visual, reading) — real UserLearningStyle rows, empty array if none selected. */
  learningStyles: { id: string; title: string }[];
  goals: GoalsContext;
  studyProgress: StudyProgressContext;
}

/** Input to the generic ChatService: provider-agnostic, UI-agnostic. */
export interface ChatRequest {
  provider?: AIProviderName;
  messages: ChatMessage[];
  context: ConversationContext;
  signal?: AbortSignal;
}

/** A fully-resolved reply, for callers that don't need token-by-token streaming (batch jobs, future non-UI callers). */
export interface ChatResponse {
  content: string;
  finishReason: "stop" | "aborted" | "error";
  error?: string;
}
