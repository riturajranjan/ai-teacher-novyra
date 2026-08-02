# AI and RAG

Two related but independent subsystems: `src/lib/ai/` (the AI Teacher chat
feature) and `src/lib/rag/` (retrieval-augmented generation over ingested
documents — foundation only, not yet wired into the chat context).

## Provider abstraction

`src/lib/ai/types.ts#AIProvider` is the single contract every model provider
implements: `streamChat({ systemPrompt, messages, signal }) -> AsyncIterable<AIStreamChunk>`.
Nothing above the `providers/` layer (`ChatService`, the API route, React
components) ever branches on which provider is active.

| Provider  | File                     | Status                                                                        |
| --------- | ------------------------ | ----------------------------------------------------------------------------- |
| Anthropic | `providers/anthropic.ts` | **Real** — the only implemented backend                                       |
| OpenAI    | `providers/openai.ts`    | Structural stub — satisfies the interface, `streamChat` yields an error chunk |
| Gemini    | `providers/gemini.ts`    | Structural stub, same shape                                                   |
| Mock      | `providers/mock.ts`      | Real, deterministic — used in tests and as the default fallback               |

`getAIProvider()` (`providers/provider.ts`) is the one place that resolves a
provider name to a concrete instance. Auto-detection from environment
variables (no explicit `provider` requested) **only ever resolves to Anthropic
or the mock** — a stray `OPENAI_API_KEY`/`GEMINI_API_KEY` in the environment
can never silently route real traffic to an unimplemented stub; those must be
requested by name explicitly. The media storage abstraction
(`src/lib/media/`, see `docs/architecture.md`) follows the identical pattern:
one real provider (Local), others stubbed, one factory function.

## Prompt and context building

- `src/lib/ai/context/context-builder.ts#buildConversationContext` — the only
  place that assembles a `ConversationContext` (board/class/subject/chapter/
  lesson facts, quiz performance) from the database for a given lesson. This
  is everything the model is allowed to know about the student and the
  lesson; it can never fabricate identity or progress.
- `src/lib/ai/prompts/builder.ts#buildFullSystemPrompt` — turns that context
  into the actual system prompt string, composed from smaller section
  builders (`prompts/system.ts`, `prompts/enrichment.ts`) rather than one
  monolithic template.

## Chat service — two layers

- **`services/chat-service.ts#streamChatResponse`** — generic and
  persistence-agnostic. Takes a `{ provider?, messages, context }` request,
  resolves the provider, builds the system prompt, and streams. Knows nothing
  about chat sessions, database rows, or ownership. Enforces a
  per-chunk timeout (45s) itself, so it applies identically regardless of
  which provider is active — providers only need to honor the `AbortSignal`
  they're given.
- **`chatService.ts#sendMessage` / `regenerateLastResponse`** — the app-level
  orchestrator wrapping the above with real plumbing: loads history via
  `chatDal.ts`, calls `buildConversationContext`, streams through
  `streamChatResponse`, and persists the accumulated assistant reply via
  `persistMessage` once the stream completes.

## Persistence

`ChatSession` is **one continuing conversation per user per lesson**
(`@@unique([userId, lessonId])`) — "reopening" a lesson's AI Teacher means
loading this same session's messages again, not picking from a list of past
sessions. `ChatMessage` rows (`role: USER | ASSISTANT`) hang off it.
`chatDal.ts` (`getOrCreateChatSession`, `getChatMessages`, `persistMessage`,
`deleteTrailingAssistantMessages` — used by regenerate, to drop the stale
reply before streaming a new one) is the DAL for all of this, ownership-scoped
the same way as every other student-facing DAL function.

## API route

`src/app/api/ai-teacher/chat/route.ts` — a streaming Route Handler (not a
Server Action, since Server Actions can't stream a `ReadableStream` response
body). Re-verifies the full ownership chain (user → subject → chapter →
lesson) via `getOrCreateChatSession` before doing anything — never trusts
client-supplied ids alone. Streams newline-delimited JSON chunks; the client
(`src/hooks/useAITeacherChat.ts`) reads the response body directly and can
abort the underlying `fetch` to stop generation early.

## RAG (`src/lib/rag/`)

Foundation for retrieval-augmented generation — ingesting source documents,
embedding their text, and retrieving relevant chunks by similarity. **Not
yet wired into the AI Teacher's context** (`buildConversationContext` doesn't
call into this module) — this is infrastructure for a future milestone.
`src/lib/rag/index.ts` is the module's public surface; code outside
`src/lib/rag` should import from there rather than reaching into a submodule
directly.

- **Ingestion** (`ingestion/`): `extractText` pulls text out of a source
  buffer (PDF via `pdf-parse`, Markdown split on headings, plain text) into
  `ExtractedBlock[]`; `chunkBlocks` splits those into overlap-free
  `TextChunk`s sized for embedding; `ingestDocument` orchestrates
  extract → chunk → embed → persist (`ingestion-dal.ts`) as one `Document` +
  many `DocumentChunk` rows.
- **Embeddings** (`embeddings/`): same real/stub-provider pattern as the AI
  chat providers — `getEmbeddingProvider()` (`embedding-provider.ts`) resolves
  to a concrete `EmbeddingProvider`; `local.ts` is the only real one today.
- **Vector store** (`vector-store/`): `VectorStore` interface, resolved via
  `getVectorStore()`. The default implementation
  (`prisma-vector-store.ts`) computes cosine similarity in application code
  over `DocumentChunk.embedding` (a plain `Float[]`, not `pgvector`) — see
  `docs/database.md`. Swapping to `pgvector`/Pinecone/Qdrant later is a
  `VectorStore` implementation swap, not a schema or caller change.
- **Retrieval** (`retrieval/retrieval-service.ts`): `retrieveRelevantChunks`/
  `retrieveForUser` — given a query and optional board/class/subject/chapter/
  lesson filters, returns the top-k most similar `DocumentChunk`s as
  `RetrievedChunk[]` with `Citation` info.
