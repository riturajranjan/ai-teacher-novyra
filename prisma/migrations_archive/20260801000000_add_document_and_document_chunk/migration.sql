-- CreateEnum
CREATE TYPE "DocumentSourceType" AS ENUM ('PDF', 'MARKDOWN', 'TEXT', 'DOCX');

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sourceType" "DocumentSourceType" NOT NULL,
    "boardId" TEXT,
    "classId" INTEGER,
    "subjectId" INTEGER,
    "chapterId" TEXT,
    "lessonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentChunk" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "pageNumber" INTEGER,
    "boardId" TEXT,
    "classId" INTEGER,
    "subjectId" INTEGER,
    "chapterId" TEXT,
    "lessonId" TEXT,
    "embedding" DOUBLE PRECISION[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Document_subjectId_idx" ON "Document"("subjectId");

-- CreateIndex
CREATE INDEX "Document_chapterId_idx" ON "Document"("chapterId");

-- CreateIndex
CREATE INDEX "Document_lessonId_idx" ON "Document"("lessonId");

-- CreateIndex
CREATE INDEX "DocumentChunk_subjectId_idx" ON "DocumentChunk"("subjectId");

-- CreateIndex
CREATE INDEX "DocumentChunk_chapterId_idx" ON "DocumentChunk"("chapterId");

-- CreateIndex
CREATE INDEX "DocumentChunk_lessonId_idx" ON "DocumentChunk"("lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentChunk_documentId_chunkIndex_key" ON "DocumentChunk"("documentId", "chunkIndex");

-- AddForeignKey
ALTER TABLE "DocumentChunk" ADD CONSTRAINT "DocumentChunk_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

