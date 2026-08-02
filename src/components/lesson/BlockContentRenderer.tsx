import { lessonContentSchema, type ContentBlock } from "@/lib/validation/admin/content-blocks";

/** Malformed/legacy JSON in Lesson.contentBlocks falls back to null (LessonContentCard then renders the plain-text `content` field) rather than crashing the lesson page. */
export function parseLessonContentBlocks(raw: unknown): ContentBlock[] | null {
  const parsed = lessonContentSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export default function BlockContentRenderer({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => (
        <BlockRenderer key={index} block={block} />
      ))}
    </div>
  );
}

function BlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "heading": {
      const HeadingTag = `h${block.level}` as "h1" | "h2" | "h3";
      return <HeadingTag className="font-headline-lg text-headline-lg text-white">{block.text}</HeadingTag>;
    }
    case "paragraph":
      return <p className="text-on-surface font-body-md leading-relaxed whitespace-pre-line">{block.text}</p>;
    case "code":
      return (
        <pre className="overflow-x-auto rounded-xl bg-surface-container-highest p-4 text-sm">
          <code>{block.code}</code>
        </pre>
      );
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {block.headers.map((header, i) => (
                  <th key={i} className="border-b border-white/10 p-2 text-left text-on-surface-variant">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="border-b border-white/5 p-2 text-on-surface">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "image":
      return (
        <figure className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- served via our own /api/media route, not a next/image-configured remote host */}
          <img src={block.url} alt={block.alt} className="w-full rounded-xl" />
          {block.caption && (
            <figcaption className="text-center text-xs text-on-surface-variant">{block.caption}</figcaption>
          )}
        </figure>
      );
    case "video":
      return (
        <figure className="space-y-2">
          <video src={block.url} controls className="w-full rounded-xl" />
          {block.caption && (
            <figcaption className="text-center text-xs text-on-surface-variant">{block.caption}</figcaption>
          )}
        </figure>
      );
    case "formula":
      return (
        <div className="space-y-1 rounded-xl bg-surface-container-highest p-4 text-center">
          <span className="font-mono-sm text-tertiary text-2xl font-bold tracking-widest">{block.latex}</span>
          {block.caption && <p className="text-xs text-on-surface-variant">{block.caption}</p>}
        </div>
      );
  }
}
