import { describe, expect, it } from "vitest";

import { buildRetrievedChunksSection, buildEnrichedPrompt } from "./enrichment";
import type { ConversationContext } from "../types";
import type { RetrievedChunk } from "@/lib/rag/types";

const baseContext: ConversationContext = {
  board: { id: "cbse", title: "CBSE" },
  schoolClass: { id: 10, title: "Class 10" },
  subject: { id: 1, title: "Physics" },
  chapter: { id: "ch1", title: "Motion", description: "Understanding motion" },
  lesson: {
    id: "l1",
    title: "Newton's First Law",
    summary: "The law of inertia",
    content: null,
    analogy: null,
    formula: null,
    aiTeacherIntro: null,
  },
  quizPerformance: { attemptCount: 0, averageScore: null, weakTopics: [], strongTopics: [] },
  learningStyles: [],
  goals: { dailyGoal: null, targetScore: null },
  studyProgress: { subjectProgressPercent: 0, completedLessonCount: 0, lessonCount: 0, studyMinutes: 0 },
};

const chunk: RetrievedChunk = {
  content: "An object at rest stays at rest unless acted on by a force.",
  score: 0.87,
  citation: { documentId: "doc-1", chunkId: "chunk-1", source: "NCERT Physics", pageNumber: 12 },
};

describe("buildRetrievedChunksSection", () => {
  it("says none found rather than omitting the section when there are no chunks — never invents a citation", () => {
    const section = buildRetrievedChunksSection([]);
    expect(section).toContain("None found");
  });

  it("numbers each chunk and includes its source and page number", () => {
    const section = buildRetrievedChunksSection([chunk]);
    expect(section).toContain("[1] (NCERT Physics, page 12)");
    expect(section).toContain("An object at rest stays at rest");
  });

  it("omits the page suffix when a chunk has no page number", () => {
    const noPage: RetrievedChunk = { ...chunk, citation: { ...chunk.citation, pageNumber: undefined } };
    const section = buildRetrievedChunksSection([noPage]);
    expect(section).toContain("[1] (NCERT Physics):");
  });
});

describe("buildEnrichedPrompt", () => {
  it("joins system prompt, student context, lesson context, and retrieved chunks as separate labeled sections", () => {
    const prompt = buildEnrichedPrompt(baseContext, [chunk]);

    expect(prompt).toContain("AI Teacher");
    expect(prompt).toContain("Student Context:");
    expect(prompt).toContain("Lesson Context:");
    expect(prompt).toContain("Retrieved Reference Material:");
    expect(prompt).toContain("NCERT Physics");
  });

  it("includes the retrieved-chunks section even with an empty result set", () => {
    const prompt = buildEnrichedPrompt(baseContext, []);
    expect(prompt).toContain("Retrieved Reference Material:");
    expect(prompt).toContain("None found");
  });
});
