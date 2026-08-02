-- CreateEnum
CREATE TYPE "QuizDifficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "topic" TEXT;

-- AlterTable
ALTER TABLE "Quiz" ADD COLUMN     "difficulty" "QuizDifficulty" NOT NULL DEFAULT 'MEDIUM',
ADD COLUMN     "timeLimitSeconds" INTEGER;
