import { describe, expect, it } from "vitest";

import {
  buildSystemPrompt,
  buildStudentContextSection,
  buildLessonContextSection,
  buildFullSystemPrompt,
} from "./builder";
import type { ConversationContext } from "../types";

const baseContext: ConversationContext = {
  board: { id: "cbse", title: "CBSE" },
  schoolClass: { id: 10, title: "Class 10" },
  subject: { id: 1, title: "Physics" },
  chapter: { id: "ch1", title: "Motion", description: "Understanding motion" },
  lesson: {
    id: "l1",
    title: "Newton's First Law",
    summary: "The law of inertia",
    content: "An object at rest stays at rest...",
    analogy: "Think of a car braking suddenly",
    formula: "F = ma",
    aiTeacherIntro: "Let's talk about inertia",
  },
  quizPerformance: {
    attemptCount: 0,
    averageScore: null,
    weakTopics: [],
    strongTopics: [],
  },
  learningStyles: [],
  goals: { dailyGoal: null, targetScore: null },
  studyProgress: { subjectProgressPercent: 0, completedLessonCount: 0, lessonCount: 0, studyMinutes: 0 },
};

describe("buildSystemPrompt", () => {
  it("returns the fixed tutor persona", () => {
    expect(buildSystemPrompt()).toContain("AI Teacher");
  });
});

describe("buildStudentContextSection", () => {
  it("says no quizzes attempted yet when attemptCount is 0", () => {
    expect(buildStudentContextSection(baseContext)).toContain("hasn't attempted any quizzes");
  });

  it("reports attempt count and average score when quizzes exist", () => {
    const section = buildStudentContextSection({
      ...baseContext,
      quizPerformance: { attemptCount: 3, averageScore: 72, weakTopics: [], strongTopics: [] },
    });
    expect(section).toContain("3");
    expect(section).toContain("72%");
  });

  it("includes weak and strong topics when present", () => {
    const section = buildStudentContextSection({
      ...baseContext,
      quizPerformance: {
        attemptCount: 2,
        averageScore: 50,
        weakTopics: [{ topic: "kinematics", correct: 1, total: 4, percent: 25 }],
        strongTopics: [{ topic: "forces", correct: 4, total: 4, percent: 100 }],
      },
    });
    expect(section).toContain("kinematics (25%)");
    expect(section).toContain("forces (100%)");
  });

  it("omits weak/strong topic lines entirely when there are none — never fabricates a topic", () => {
    const section = buildStudentContextSection(baseContext);
    expect(section).not.toContain("Weak topics");
    expect(section).not.toContain("Strong topics");
  });

  it("says no preferred learning style when none is set", () => {
    expect(buildStudentContextSection(baseContext)).toContain("hasn't set a preferred learning style");
  });

  it("includes learning style and goals when set on the real profile", () => {
    const section = buildStudentContextSection({
      ...baseContext,
      learningStyles: [{ id: "visual", title: "Visual" }],
      goals: {
        dailyGoal: { id: "steady", title: "Steady", duration: "60 mins / day" },
        targetScore: { id: 1, title: "90+", score: "90-100" },
      },
    });
    expect(section).toContain("Preferred learning style: Visual");
    expect(section).toContain("Daily study goal: Steady (60 mins / day)");
    expect(section).toContain("Target score: 90+ (90-100)");
  });

  it("says no lessons started yet when the subject has no lessons completed", () => {
    expect(buildStudentContextSection(baseContext)).toContain("hasn't started any lessons in this subject yet");
  });

  it("reports real subject progress and study minutes when lessons exist", () => {
    const section = buildStudentContextSection({
      ...baseContext,
      studyProgress: { subjectProgressPercent: 40, completedLessonCount: 2, lessonCount: 5, studyMinutes: 95 },
    });
    expect(section).toContain("Subject progress: 2/5 lessons complete (40%), 95 minutes studied total.");
  });
});

describe("buildLessonContextSection", () => {
  it("always includes chapter, lesson title, and summary", () => {
    const section = buildLessonContextSection(baseContext);
    expect(section).toContain("Motion");
    expect(section).toContain("Newton's First Law");
    expect(section).toContain("The law of inertia");
  });

  it("omits optional fields (analogy/formula/intro) when absent", () => {
    const section = buildLessonContextSection({
      ...baseContext,
      lesson: { ...baseContext.lesson, analogy: null, formula: null, aiTeacherIntro: null },
    });
    expect(section).not.toContain("Analogy:");
    expect(section).not.toContain("Formula:");
    expect(section).not.toContain("Suggested intro:");
  });
});

describe("buildFullSystemPrompt", () => {
  it("joins the system prompt, student context, and lesson context as separate labeled sections", () => {
    const full = buildFullSystemPrompt(baseContext);
    expect(full).toContain("AI Teacher");
    expect(full).toContain("Student Context:");
    expect(full).toContain("Lesson Context:");
  });
});
