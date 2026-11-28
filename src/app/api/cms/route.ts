import { NextResponse } from "next/server";
import { renameSync, writeFileSync } from "node:fs";
import { CONTENT_FILE, canEdit } from "@/lib/content";

// Saves the whole content file. Only works under `npm run dev`; the published
// site is read-only.
export async function POST(req: Request) {
  if (!canEdit) return NextResponse.json({ error: "Editing is only available locally." }, { status: 403 });
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object" || !Array.isArray(data.projects) || !data.site || !data.home) {
    return NextResponse.json({ error: "That doesn't look like portfolio content." }, { status: 400 });
  }
  const tmp = `${CONTENT_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n");
  renameSync(tmp, CONTENT_FILE);
  return NextResponse.json({ ok: true, savedAt: Date.now() });
}
