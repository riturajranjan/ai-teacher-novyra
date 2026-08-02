import { notFound } from "next/navigation";

import { getLessonById } from "@/lib/admin/lessonDal";
import { listChapters } from "@/lib/admin/chapterDal";
import { listMedia } from "@/lib/admin/mediaDal";
import LessonForm from "@/components/admin/lessons/LessonForm";

export default async function EditLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lesson, chapters, media] = await Promise.all([getLessonById(id), listChapters(), listMedia()]);
  if (!lesson) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Edit lesson</h1>
      <LessonForm mode="edit" chapters={chapters} mediaLibrary={media} initial={lesson} />
    </div>
  );
}
