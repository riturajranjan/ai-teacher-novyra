-- CreateEnum
CREATE TYPE "LessonType" AS ENUM ('CONCEPT', 'PRACTICE', 'REVISION');

-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN     "isPreview" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lessonType" "LessonType" NOT NULL DEFAULT 'CONCEPT';
