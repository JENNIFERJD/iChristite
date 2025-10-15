-- AlterTable
ALTER TABLE "public"."recordings" ADD COLUMN     "ai_score" INTEGER,
ADD COLUMN     "strength" TEXT,
ADD COLUMN     "weakness" TEXT;
