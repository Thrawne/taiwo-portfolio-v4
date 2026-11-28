"use client";

import { useState } from "react";
import type { Media } from "@/content/types";
import { MediaEl } from "@/components/MediaEl";
import { pickFile, uploadFile, useCms, type Path } from "./store";

// An image or video that, in edit mode, can be swapped by clicking "Replace".
export function EditableMedia({ path, media, eager }: { path: Path; media: Media; eager?: boolean }) {
  const { editing, update } = useCms();
  const [busy, setBusy] = useState<string | null>(null);

  const replace = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = await pickFile();
    if (!file) return;
    setBusy("Uploading…");
    try {
      const { src, kind } = await uploadFile(file);
      update(path, { ...media, src, kind });
      setBusy(null);
    } catch (err) {
      setBusy(err instanceof Error ? err.message : "Upload failed");
      setTimeout(() => setBusy(null), 4000);
    }
  };

  return (
    <>
      {media.src ? <MediaEl key={media.src} media={media} eager={eager} /> : <div className="media-empty">No media yet</div>}
      {editing && (
        <button type="button" className="media-replace" onClick={replace} disabled={!!busy}>
          {busy ?? (media.src ? "Replace" : "Add image or video")}
        </button>
      )}
    </>
  );
}
