"use client";

import { useRef, useState, useTransition } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/admin/Field";
import { uploadMediaAction } from "@/app/actions/admin/media";
import type { ContentBlock } from "@/lib/validation/admin/content-blocks";

export interface MediaLibraryItem {
  id: string;
  url: string;
  mimeType: string;
}

interface BlockEditorProps {
  value: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  mediaLibrary: MediaLibraryItem[];
}

const BLOCK_LABELS: Record<ContentBlock["type"], string> = {
  heading: "Heading",
  paragraph: "Paragraph",
  code: "Code",
  table: "Table",
  image: "Image",
  video: "Video",
  formula: "Formula",
};

function createDefaultBlock(type: ContentBlock["type"]): ContentBlock {
  switch (type) {
    case "heading":
      return { type: "heading", level: 2, text: "" };
    case "paragraph":
      return { type: "paragraph", text: "" };
    case "code":
      return { type: "code", language: "javascript", code: "" };
    case "table":
      return { type: "table", headers: ["Column 1", "Column 2"], rows: [["", ""]] };
    case "image":
      return { type: "image", mediaId: "", url: "", alt: "" };
    case "video":
      return { type: "video", mediaId: "", url: "" };
    case "formula":
      return { type: "formula", latex: "" };
  }
}

export default function BlockEditor({ value, onChange, mediaLibrary }: BlockEditorProps) {
  const updateBlock = (index: number, block: ContentBlock) => {
    onChange(value.map((existing, i) => (i === index ? block : existing)));
  };

  const removeBlock = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.map((block, index) => (
        <div key={index} className="space-y-2 rounded-lg border border-border p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-muted-foreground">{BLOCK_LABELS[block.type]}</span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => moveBlock(index, -1)}
                disabled={index === 0}
              >
                <ChevronUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => moveBlock(index, 1)}
                disabled={index === value.length - 1}
              >
                <ChevronDown />
              </Button>
              <Button type="button" variant="destructive" size="icon-xs" onClick={() => removeBlock(index)}>
                <Trash2 />
              </Button>
            </div>
          </div>
          <BlockFields block={block} onChange={(next) => updateBlock(index, next)} mediaLibrary={mediaLibrary} />
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        {(Object.keys(BLOCK_LABELS) as ContentBlock["type"][]).map((type) => (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange([...value, createDefaultBlock(type)])}
          >
            <Plus className="size-3.5" /> {BLOCK_LABELS[type]}
          </Button>
        ))}
      </div>
    </div>
  );
}

function BlockFields({
  block,
  onChange,
  mediaLibrary,
}: {
  block: ContentBlock;
  onChange: (block: ContentBlock) => void;
  mediaLibrary: MediaLibraryItem[];
}) {
  switch (block.type) {
    case "heading":
      return (
        <div className="flex gap-2">
          <Select
            value={block.level}
            onChange={(e) => onChange({ ...block, level: Number(e.target.value) as 1 | 2 | 3 })}
            className="w-20"
          >
            <option value={1}>H1</option>
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </Select>
          <Input
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder="Heading text"
            className="flex-1"
          />
        </div>
      );
    case "paragraph":
      return (
        <Textarea
          rows={4}
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
          placeholder="Paragraph text"
        />
      );
    case "code":
      return (
        <div className="space-y-2">
          <Input
            value={block.language}
            onChange={(e) => onChange({ ...block, language: e.target.value })}
            placeholder="Language, e.g. python"
          />
          <Textarea
            rows={6}
            className="font-mono text-xs"
            value={block.code}
            onChange={(e) => onChange({ ...block, code: e.target.value })}
            placeholder="Code"
          />
        </div>
      );
    case "table":
      return <TableBlockFields block={block} onChange={onChange} />;
    case "image":
      return <MediaBlockFields kind="image" block={block} onChange={onChange} mediaLibrary={mediaLibrary} />;
    case "video":
      return <MediaBlockFields kind="video" block={block} onChange={onChange} mediaLibrary={mediaLibrary} />;
    case "formula":
      return (
        <div className="space-y-2">
          <Input
            className="font-mono"
            value={block.latex}
            onChange={(e) => onChange({ ...block, latex: e.target.value })}
            placeholder="LaTeX, e.g. E = mc^2"
          />
          <Input
            value={block.caption ?? ""}
            onChange={(e) => onChange({ ...block, caption: e.target.value || undefined })}
            placeholder="Caption (optional)"
          />
        </div>
      );
  }
}

function TableBlockFields({
  block,
  onChange,
}: {
  block: Extract<ContentBlock, { type: "table" }>;
  onChange: (block: ContentBlock) => void;
}) {
  const setHeader = (col: number, text: string) => {
    onChange({ ...block, headers: block.headers.map((h, i) => (i === col ? text : h)) });
  };
  const setCell = (row: number, col: number, text: string) => {
    onChange({
      ...block,
      rows: block.rows.map((r, ri) => (ri === row ? r.map((c, ci) => (ci === col ? text : c)) : r)),
    });
  };
  const addColumn = () => {
    onChange({
      ...block,
      headers: [...block.headers, `Column ${block.headers.length + 1}`],
      rows: block.rows.map((row) => [...row, ""]),
    });
  };
  const removeColumn = (col: number) => {
    onChange({
      ...block,
      headers: block.headers.filter((_, i) => i !== col),
      rows: block.rows.map((row) => row.filter((_, i) => i !== col)),
    });
  };
  const addRow = () => onChange({ ...block, rows: [...block.rows, block.headers.map(() => "")] });
  const removeRow = (row: number) => onChange({ ...block, rows: block.rows.filter((_, i) => i !== row) });

  return (
    <div className="space-y-2 overflow-x-auto">
      <table className="text-xs">
        <thead>
          <tr>
            {block.headers.map((header, col) => (
              <th key={col} className="p-1">
                <div className="flex items-center gap-1">
                  <Input value={header} onChange={(e) => setHeader(col, e.target.value)} className="w-28" />
                  <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeColumn(col)}>
                    <Trash2 />
                  </Button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, col) => (
                <td key={col} className="p-1">
                  <Input value={cell} onChange={(e) => setCell(rowIndex, col, e.target.value)} className="w-28" />
                </td>
              ))}
              <td>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => removeRow(rowIndex)}>
                  <Trash2 />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addColumn}>
          Add column
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={addRow}>
          Add row
        </Button>
      </div>
    </div>
  );
}

function MediaBlockFields({
  kind,
  block,
  onChange,
  mediaLibrary,
}: {
  kind: "image" | "video";
  block: Extract<ContentBlock, { type: "image" | "video" }>;
  onChange: (block: ContentBlock) => void;
  mediaLibrary: MediaLibraryItem[];
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = mediaLibrary.filter((item) => item.mimeType.startsWith(`${kind}/`));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const formData = new FormData();
    formData.set("file", file);

    startTransition(async () => {
      const result = await uploadMediaAction(formData);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      onChange({ ...block, mediaId: result.media.id, url: result.media.url });
      if (fileInputRef.current) fileInputRef.current.value = "";
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Select
          value={block.mediaId}
          onChange={(e) => {
            const selected = filtered.find((item) => item.id === e.target.value);
            onChange({ ...block, mediaId: e.target.value, url: selected?.url ?? block.url });
          }}
          className="flex-1"
        >
          <option value="">Select existing {kind}…</option>
          {filtered.map((item) => (
            <option key={item.id} value={item.id}>
              {item.url}
            </option>
          ))}
        </Select>
        <input
          ref={fileInputRef}
          type="file"
          accept={`${kind}/*`}
          onChange={handleFileChange}
          className="hidden"
          id={`upload-${kind}`}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="size-3.5" /> {isPending ? "Uploading…" : "Upload"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {block.url && (
        <p className="truncate text-xs text-muted-foreground">
          Selected: <span className="font-mono">{block.url}</span>
        </p>
      )}
      {kind === "image" && (
        <Input
          value={"alt" in block ? block.alt : ""}
          onChange={(e) => onChange({ ...block, alt: e.target.value } as ContentBlock)}
          placeholder="Alt text"
        />
      )}
      <Input
        value={block.caption ?? ""}
        onChange={(e) => onChange({ ...block, caption: e.target.value || undefined })}
        placeholder="Caption (optional)"
      />
    </div>
  );
}
