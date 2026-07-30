import { describe, expect, it } from "vitest";

import { computeChapterLearningState, isLessonLocked, type LessonStateInput } from "./chapterState";
import { computeChapterLocked } from "./lock";

function lesson(id: string, overrides: Partial<LessonStateInput> = {}): LessonStateInput {
  return { id, isPreview: false, estimatedMinutes: 10, ...overrides };
}

describe("computeChapterLearningState", () => {
  it("returns the honest empty state for a chapter with zero lessons", () => {
    const state = computeChapterLearningState([], new Set(), false);

    expect(state.totalLessons).toBe(0);
    expect(state.completedLessons).toBe(0);
    expect(state.remainingLessons).toBe(0);
    expect(state.completionPercent).toBe(0);
    expect(state.estimatedRemainingMinutes).toBe(0);
    expect(state.nextLessonId).toBeNull();
    expect(state.isChapterComplete).toBe(false); // empty, not completed — a distinct state
  });

  it("reports honest zero progress for a chapter with lessons but no completions yet — only the first lesson unlocked", () => {
    const lessons = [lesson("l1"), lesson("l2"), lesson("l3")];

    const state = computeChapterLearningState(lessons, new Set(), false);

    expect(state.totalLessons).toBe(3);
    expect(state.completedLessons).toBe(0);
    expect(state.remainingLessons).toBe(3);
    expect(state.completionPercent).toBe(0);
    expect(state.nextLessonId).toBe("l1");
    expect(state.lessonStates.find((l) => l.id === "l1")?.isLocked).toBe(false);
    expect(state.lessonStates.find((l) => l.id === "l2")?.isLocked).toBe(true);
    expect(state.lessonStates.find((l) => l.id === "l3")?.isLocked).toBe(true);
  });

  it("computes total/completed/remaining/percent for a partially completed chapter", () => {
    const lessons = [lesson("l1"), lesson("l2"), lesson("l3"), lesson("l4")];
    const completed = new Set(["l1", "l2", "l3"]);

    const state = computeChapterLearningState(lessons, completed, false);

    expect(state.totalLessons).toBe(4);
    expect(state.completedLessons).toBe(3);
    expect(state.remainingLessons).toBe(1);
    expect(state.completionPercent).toBe(75);
  });

  it("picks the first incomplete lesson (in order) as the next lesson", () => {
    const lessons = [lesson("l1"), lesson("l2"), lesson("l3")];
    const completed = new Set(["l1"]);

    const state = computeChapterLearningState(lessons, completed, false);

    expect(state.nextLessonId).toBe("l2");
  });

  it("marks the chapter complete once every lesson is completed, with no next lesson", () => {
    const lessons = [lesson("l1"), lesson("l2")];
    const completed = new Set(["l1", "l2"]);

    const state = computeChapterLearningState(lessons, completed, false);

    expect(state.isChapterComplete).toBe(true);
    expect(state.nextLessonId).toBeNull();
    expect(state.remainingLessons).toBe(0);
  });

  it("sums estimatedMinutes across only the not-yet-completed lessons", () => {
    const lessons = [
      lesson("l1", { estimatedMinutes: 5 }),
      lesson("l2", { estimatedMinutes: 15 }),
      lesson("l3", { estimatedMinutes: null }),
    ];
    const completed = new Set(["l1"]);

    const state = computeChapterLearningState(lessons, completed, false);

    expect(state.estimatedRemainingMinutes).toBe(15);
  });

  it("locks every lesson (including the first) when the chapter itself is locked, so there is no next lesson to continue to", () => {
    const lessons = [lesson("l1"), lesson("l2")];
    const completed = new Set<string>();

    const state = computeChapterLearningState(lessons, completed, true);

    expect(state.lessonStates.every((l) => l.isLocked)).toBe(true);
    expect(state.nextLessonId).toBeNull();
    expect(state.isChapterComplete).toBe(false);
  });

  it("still surfaces a preview lesson as unlocked and continuable even when the chapter is locked", () => {
    const lessons = [lesson("l1"), lesson("l2", { isPreview: true })];
    const completed = new Set<string>();

    const state = computeChapterLearningState(lessons, completed, true);

    expect(state.lessonStates.find((l) => l.id === "l2")?.isLocked).toBe(false);
    expect(state.nextLessonId).toBe("l2");
  });

  it("unlocks the next lesson once its predecessor is completed", () => {
    const lessons = [lesson("l1"), lesson("l2"), lesson("l3")];
    const completed = new Set(["l1"]);

    const state = computeChapterLearningState(lessons, completed, false);

    expect(state.lessonStates.find((l) => l.id === "l2")?.isLocked).toBe(false);
    expect(state.lessonStates.find((l) => l.id === "l3")?.isLocked).toBe(true);
  });
});

describe("isLessonLocked", () => {
  it("looks up the lock state for a given lesson id within a computed state", () => {
    const lessons = [lesson("l1"), lesson("l2")];
    const state = computeChapterLearningState(lessons, new Set(), false);

    expect(isLessonLocked("l1", state)).toBe(false);
    expect(isLessonLocked("l2", state)).toBe(true);
  });

  it("fails closed (treats as locked) for a lesson id that isn't part of this chapter's state", () => {
    const state = computeChapterLearningState([lesson("l1")], new Set(), false);

    expect(isLessonLocked("not-in-this-chapter", state)).toBe(true);
  });

  it("rejects a direct hit on a locked lesson — the exact check the lesson route runs before rendering", () => {
    // Chapter 1 (index 0) is only 50% done, so chapter 2 (index 1) is locked —
    // same computeChapterLocked call the lesson page makes from sibling chapters.
    const allChapterProgress = [50, 0];
    const chapterLocked = computeChapterLocked(1, allChapterProgress);
    const chapter2Lessons = [lesson("c2-l1"), lesson("c2-l2")];

    const state = computeChapterLearningState(chapter2Lessons, new Set(), chapterLocked);

    expect(chapterLocked).toBe(true);
    expect(isLessonLocked("c2-l1", state)).toBe(true); // even the first lesson of a locked chapter is rejected
    expect(isLessonLocked("c2-l2", state)).toBe(true);
  });

  it("allows a direct hit on the one lesson that's genuinely unlocked", () => {
    const allChapterProgress = [100];
    const chapterLocked = computeChapterLocked(1, allChapterProgress);
    const chapter2Lessons = [lesson("c2-l1"), lesson("c2-l2")];

    const state = computeChapterLearningState(chapter2Lessons, new Set(), chapterLocked);

    expect(chapterLocked).toBe(false);
    expect(isLessonLocked("c2-l1", state)).toBe(false);
    expect(isLessonLocked("c2-l2", state)).toBe(true); // still locked — its own predecessor isn't done
  });
});
