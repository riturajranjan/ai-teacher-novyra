"use server";

import { revalidatePath } from "next/cache";

import { requireUser, getOnboardingProfile } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { NOTE_CREATED_XP } from "@/lib/gamification";
import { saveNoteSchema, noteLessonIdSchema } from "@/lib/validation/note";

export type SaveNoteState = { error?: string } | undefined;

/**
 * One note per user per lesson (Note is unique on [userId, lessonId]) —
 * saving is an upsert. Activity(NOTE_CREATED) only fires the first time a
 * note is created for a lesson, not on every edit, mirroring the
 * hadCompletionToday guard in completeStudyPlanTask.
 */
export async function saveNote(input: { lessonId: string; content: string }): Promise<SaveNoteState> {
  const user = await requireUser();

  const parsed = saveNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { lessonId, content } = parsed.data;

  const profile = await getOnboardingProfile();
  const selectedSubjectIds = profile?.subjects.map((row) => row.subject.id) ?? [];
  if (selectedSubjectIds.length === 0) {
    return { error: "Finish onboarding before taking notes." };
  }

  const lesson = await prisma.lesson.findFirst({
    where: { id: lessonId, chapter: { subjectId: { in: selectedSubjectIds } } },
    select: { id: true, chapterId: true, chapter: { select: { subjectId: true } } },
  });
  if (!lesson) {
    return { error: "That lesson isn't part of your selected subjects." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.note.findUnique({
        where: { userId_lessonId: { userId: user.id, lessonId } },
      });

      await tx.note.upsert({
        where: { userId_lessonId: { userId: user.id, lessonId } },
        create: { userId: user.id, lessonId, content },
        update: { content },
      });

      if (!existing) {
        await tx.activity.create({
          data: {
            userId: user.id,
            type: "NOTE_CREATED",
            subjectId: lesson.chapter.subjectId,
            chapterId: lesson.chapterId,
            lessonId,
            title: "Created a note",
            xp: NOTE_CREATED_XP,
          },
        });
      }
    });

    revalidatePath(`/subject/${lesson.chapter.subjectId}/chapter/${lesson.chapterId}/lesson/${lessonId}`);
    return undefined;
  } catch {
    return { error: "Could not save this note." };
  }
}

export type DeleteNoteState = { error?: string } | undefined;

/** Ownership is implicit in the [userId, lessonId] lookup — there is no id param a caller could spoof to reach another user's note. */
export async function deleteNote(input: { lessonId: string }): Promise<DeleteNoteState> {
  const user = await requireUser();

  const parsed = noteLessonIdSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { lessonId } = parsed.data;

  const existing = await prisma.note.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId } },
    select: { id: true, lesson: { select: { chapterId: true, chapter: { select: { subjectId: true } } } } },
  });
  if (!existing) {
    return { error: "Note not found." };
  }

  try {
    await prisma.note.delete({ where: { id: existing.id } });
    revalidatePath(
      `/subject/${existing.lesson.chapter.subjectId}/chapter/${existing.lesson.chapterId}/lesson/${lessonId}`,
    );
    revalidatePath("/smart-notes");
    return undefined;
  } catch {
    return { error: "Could not delete this note." };
  }
}

export type ToggleNotePinnedState = { error: string } | { isPinned: boolean };

export async function toggleNotePinned(input: { lessonId: string }): Promise<ToggleNotePinnedState> {
  const user = await requireUser();

  const parsed = noteLessonIdSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { lessonId } = parsed.data;

  const existing = await prisma.note.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } } });
  if (!existing) {
    return { error: "Note not found." };
  }

  try {
    const updated = await prisma.note.update({
      where: { id: existing.id },
      data: { isPinned: !existing.isPinned },
    });
    revalidatePath("/smart-notes");
    return { isPinned: updated.isPinned };
  } catch {
    return { error: "Could not update this note." };
  }
}

export interface NoteSummary {
  id: string;
  content: string;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitle: string;
  subjectId: number;
  subjectTitle: string;
}

/**
 * Every note the current user has ever written, most recently edited first —
 * real Note rows joined through their real lesson/chapter/subject, never a
 * fabricated "18 AI Notes" summary. Powers the Smart Notes page (recent,
 * pinned, and search all filter/sort this same real list) — Search is done
 * client-side over this array rather than a second server round-trip per
 * keystroke.
 */
export async function getNotesForUser(): Promise<NoteSummary[]> {
  const user = await requireUser();

  const notes = await prisma.note.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      lesson: {
        select: {
          id: true,
          title: true,
          chapter: { select: { id: true, title: true, subject: { select: { id: true, title: true } } } },
        },
      },
    },
  });

  return notes.map((note) => ({
    id: note.id,
    content: note.content,
    isPinned: note.isPinned,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    lessonId: note.lesson.id,
    lessonTitle: note.lesson.title,
    chapterId: note.lesson.chapter.id,
    chapterTitle: note.lesson.chapter.title,
    subjectId: note.lesson.chapter.subject.id,
    subjectTitle: note.lesson.chapter.subject.title,
  }));
}
