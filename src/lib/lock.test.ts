import { describe, expect, it } from "vitest";

import { computeChapterLocked, computeLessonLocked, type LessonLockInput } from "./lock";

describe("computeChapterLocked", () => {
  it("never locks the first chapter, regardless of progress", () => {
    expect(computeChapterLocked(0, [])).toBe(false);
    expect(computeChapterLocked(0, [0, 0, 0])).toBe(false);
  });

  it("locks a chapter when any earlier chapter is below 100%", () => {
    expect(computeChapterLocked(1, [50])).toBe(true);
    expect(computeChapterLocked(2, [100, 99])).toBe(true);
  });

  it("unlocks a chapter once every earlier chapter is 100%", () => {
    expect(computeChapterLocked(1, [100])).toBe(false);
    expect(computeChapterLocked(2, [100, 100])).toBe(false);
  });
});

describe("computeLessonLocked", () => {
  const lessons: LessonLockInput[] = [
    { isPreview: false, completed: true },
    { isPreview: false, completed: false },
    { isPreview: false, completed: false },
  ];

  it("never locks the first lesson when its chapter is unlocked", () => {
    expect(computeLessonLocked(0, lessons, false)).toBe(false);
  });

  it("unlocks a lesson once the previous lesson is completed", () => {
    expect(computeLessonLocked(1, lessons, false)).toBe(false);
  });

  it("locks a lesson while the previous lesson is still incomplete", () => {
    expect(computeLessonLocked(2, lessons, false)).toBe(true);
  });

  it("locks every lesson in a locked chapter", () => {
    expect(computeLessonLocked(0, lessons, true)).toBe(true);
    expect(computeLessonLocked(1, lessons, true)).toBe(true);
  });

  it("never locks a preview lesson, even mid-chapter with an incomplete predecessor or a locked chapter", () => {
    const withPreview: LessonLockInput[] = [
      { isPreview: false, completed: false },
      { isPreview: true, completed: false },
    ];
    expect(computeLessonLocked(1, withPreview, false)).toBe(false);
    expect(computeLessonLocked(1, withPreview, true)).toBe(false);
  });
});
