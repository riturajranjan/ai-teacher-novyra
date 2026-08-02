import { listChapters } from "@/lib/admin/chapterDal";
import { listMedia } from "@/lib/admin/mediaDal";
import LessonForm from "@/components/admin/lessons/LessonForm";

export default async function NewLessonPage() {
  const [chapters, media] = await Promise.all([listChapters(), listMedia()]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">New lesson</h1>
      <LessonForm mode="create" chapters={chapters} mediaLibrary={media} />
    </div>
  );
}
