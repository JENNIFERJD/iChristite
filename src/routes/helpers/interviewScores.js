// src/routes/helpers/interviewScores.js
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

/**
 * Recomputes and updates interview.aiScore as the average of recording.aiScore
 * Ignores recordings where aiScore is null.
 * Returns the computed average (float) or null if no recordings have aiScore.
 */
export async function recomputeInterviewAiScore(interviewId) {
  if (!interviewId) return null;

  const agg = await prisma.recording.aggregate({
    where: { interviewId: Number(interviewId), aiScore: { not: null } },
    _avg: { aiScore: true },
    _count: { aiScore: true }
  });

  const avg = agg._avg && agg._avg.aiScore !== null ? Number(agg._avg.aiScore) : null;
  const count = agg._count ? agg._count.aiScore : 0;

  // Update interview.aiScore (nullable) and optionally store count if you want
  await prisma.interview.update({
    where: { id: Number(interviewId) },
    data: { aiScore: avg } // add aiScoreCount: count if you added that column
  });

  return { avg, count };
}

