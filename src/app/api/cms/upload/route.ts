import { NextResponse } from "next/server";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { canEdit } from "@/lib/content";

const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
const MAX = 80 * 1024 * 1024;

// Drops an uploaded image or video into public/media and returns its URL.
export async function POST(req: Request) {
  if (!canEdit) return NextResponse.json({ error: "Uploads are only available locally." }, { status: 403 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: `Can't use ${file.type || "that file type"}.` }, { status: 415 });
  if (file.size > MAX) return NextResponse.json({ error: "Over 80 MB. Compress it first." }, { status: 413 });

  const base =
    file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "upload";
  const name = `${base}-${Date.now().toString(36)}.${ext}`;
  const dir = path.join(process.cwd(), "public/media");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ src: `/media/${name}`, kind: file.type.startsWith("video/") ? "video" : "image" });
}
