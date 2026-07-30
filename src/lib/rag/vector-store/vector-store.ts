import "server-only";

import type { VectorStore, VectorStoreName } from "../types";
import { PrismaVectorStore } from "./prisma-vector-store";
import { PineconeVectorStore } from "./pinecone";
import { QdrantVectorStore } from "./qdrant";

/**
 * The one place that knows which concrete vector backend is active — mirrors
 * getAIProvider/getEmbeddingProvider. Pinecone/Qdrant are wired into the
 * registry but not yet backed by a real client; only reachable via an
 * explicit getVectorStore("pinecone"|"qdrant") request. Auto-detection from
 * environment variables only ever resolves to the implemented backend
 * (prisma), so a stray PINECONE_API_KEY/QDRANT_URL can't silently misroute
 * retrieval traffic to a stub.
 */
export function getVectorStore(preferred?: VectorStoreName): VectorStore {
  const name = preferred ?? "prisma";

  switch (name) {
    case "pinecone": {
      const apiKey = process.env.PINECONE_API_KEY;
      if (apiKey) return new PineconeVectorStore(apiKey);
      break;
    }
    case "qdrant": {
      const url = process.env.QDRANT_URL;
      if (url) return new QdrantVectorStore(url);
      break;
    }
  }

  return new PrismaVectorStore();
}
