/**
 * Public surface of the provider-agnostic AI module. Anything outside
 * src/lib/ai should import from here (or from ./chatService / ./chatDal for
 * the app-specific persistence-aware orchestration) rather than reaching
 * into providers/, prompts/, context/, or services/ directly.
 */

export type {
  ChatRole,
  ChatMessage,
  AIStreamChunk,
  StreamChatParams,
  AIProvider,
  AIProviderName,
  ConversationContext,
  QuizPerformanceContext,
  ChatRequest,
  ChatResponse,
  TokenUsage,
} from "./types";

export { getAIProvider } from "./providers/provider";

export { buildSystemPrompt } from "./prompts/system";
export { buildStudentContextSection, buildLessonContextSection, buildFullSystemPrompt } from "./prompts/builder";

export { buildConversationContext } from "./context/context-builder";

export { streamChatResponse, getChatResponse } from "./services/chat-service";

export { sendMessage, regenerateLastResponse } from "./chatService";

export { checkAndRecordRateLimit } from "./rateLimit";
