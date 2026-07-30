/**
 * Pure logic shared between a manual "Submit" click and an auto-submit on
 * timer expiry, so the two triggers can never grade differently.
 */

/** Every question gets a responses entry — unanswered ones get null rather than being omitted, so a timeout submit grades identically to a manual one. */
export function buildQuizResponses(
  questionIds: string[],
  answers: Map<string, string | null>,
): { questionId: string; selectedOptionId: string | null }[] {
  return questionIds.map((questionId) => ({
    questionId,
    selectedOptionId: answers.get(questionId) ?? null,
  }));
}

/** Never negative — the countdown floors at 0 rather than going negative. */
export function computeNextRemainingSeconds(remainingSeconds: number): number {
  return Math.max(0, remainingSeconds - 1);
}

export function hasTimerExpired(remainingSeconds: number): boolean {
  return remainingSeconds <= 0;
}
