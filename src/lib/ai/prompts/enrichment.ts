import type { RetrievedChunk } from "@/lib/rag/types";
import type { ConversationContext } from "../types";
import { buildSystemPrompt } from "./system";
import { buildStudentContextSection, buildLessonContextSection } from "./builder";

/**
 * RAG's contribution to the prompt: numbered, cited excerpts the model can
 * ground its answer in. Deliberately says "None found" rather than omitting
 * the section when there are no chunks, so the model never mistakes an
 * empty corpus for permission to invent a citation.
 */
export function buildRetrievedChunksSection(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return "Retrieved Reference Material:\nNone found for this question — answer from the Lesson Context above only, and don't invent a citation.";
  }

  const lines = chunks.map((chunk, index) => {
    const pageSuffix = chunk.citation.pageNumber ? `, page ${chunk.citation.pageNumber}` : "";
    return `[${index + 1}] (${chunk.citation.source}${pageSuffix}): ${chunk.content}`;
  });

  return `Retrieved Reference Material:\n${lines.join("\n")}`;
}

/**
 * The enriched prompt: System Prompt + Student Context + Lesson Context +
 * Retrieved Reference Material, joined into one structured system prompt —
 * same "sections joined, User Question stays a separate message turn"
 * convention buildFullSystemPrompt (prompts/builder.ts) already uses.
 *
 * Not yet called from chatService.sendMessage — RetrievalService has no
 * real ingested corpus to search yet (LocalEmbeddingProvider is a
 * placeholder, not a real embedding model), so wiring this into the live
 * AI Teacher flow is deferred to the next milestone rather than done here.
 */
export function buildEnrichedPrompt(context: ConversationContext, retrievedChunks: RetrievedChunk[]): string {
  return [
    buildSystemPrompt(),
    buildStudentContextSection(context),
    buildLessonContextSection(context),
    buildRetrievedChunksSection(retrievedChunks),
  ].join("\n\n");
}
