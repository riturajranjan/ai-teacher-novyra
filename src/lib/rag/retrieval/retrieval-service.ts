import "server-only";

import { getCurrentUser, getOnboardingProfile, getLessonDetail } from "@/lib/dal";
import { getEmbeddingProvider } from "../embeddings/embedding-provider";
import { getVectorStore } from "../vector-store/vector-store";
import type { RetrievalQuery, RetrievedChunk } from "../types";

const DEFAULT_TOP_K = 5;

/**
 * The core RetrievalService: embeds the question, searches the active
 * VectorStore scoped by whatever board/class/subject/chapter/lesson filter
 * it's given, and returns ranked chunks with citations.
 *
 * This function trusts its filter completely — it does not itself verify
 * that the caller is authorized to see content tagged with those ids.
 * retrieveForUser below is the authorization-checked entry point; any
 * caller that hasn't already verified ownership must go through that one,
 * never this one directly (same layering ContextBuilder/ChatService use).
 */
export async function retrieveRelevantChunks(query: RetrievalQuery): Promise<RetrievedChunk[]> {
  const { question, topK, ...filter } = query;

  const embeddingProvider = getEmbeddingProvider();
  const [embedding] = await embeddingProvider.embed([question]);

  const vectorStore = getVectorStore();
  const results = await vectorStore.search(embedding, filter, topK ?? DEFAULT_TOP_K);

  return results.map((result) => ({
    content: result.content,
    score: result.score,
    citation: {
      documentId: result.documentId,
      chunkId: result.chunkId,
      source: result.metadata.source,
      pageNumber: result.metadata.pageNumber,
    },
  }));
}

/**
 * The authorization-checked entry point: re-derives the board/class/
 * subject/chapter/lesson filter from the current user's own onboarding
 * profile and verified lesson ownership — never from a client-supplied
 * subjectId/boardId — so a caller can never retrieve chunks tagged for
 * content it isn't authorized to see. Returns an empty result (never an
 * error) for an unauthenticated user, incomplete onboarding, or a lesson
 * the user can't access, matching ContextBuilder's fail-closed pattern.
 */
export async function retrieveForUser(params: {
  chapterId: string;
  lessonId: string;
  question: string;
  topK?: number;
}): Promise<RetrievedChunk[]> {
  const user = await getCurrentUser();
  if (!user) return [];

  const profile = await getOnboardingProfile();
  if (!profile?.board || !profile.schoolClass) return [];

  const lesson = await getLessonDetail(params.chapterId, params.lessonId);
  if (!lesson) return [];

  return retrieveRelevantChunks({
    question: params.question,
    topK: params.topK,
    boardId: profile.board.id,
    classId: profile.schoolClass.id,
    subjectId: lesson.chapter.subject.id,
    chapterId: lesson.chapter.id,
    lessonId: lesson.id,
  });
}
