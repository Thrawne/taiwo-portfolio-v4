import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Content } from "@/content/types";

export const CONTENT_FILE = path.join(process.cwd(), "src/content/content.json");

export const canEdit = process.env.NODE_ENV === "development";

// Read from disk on every call instead of importing, so saving from the editor
// doesn't trigger a hot reload that would yank the caret out of what you're typing.
export function readContent(): Content {
  const c = JSON.parse(readFileSync(CONTENT_FILE, "utf8")) as Content;
  if (canEdit) return c;
  // Notes to self never leave your machine.
  for (const p of c.projects) p.body = p.body.filter((b) => b.type !== "todo");
  c.process.note = "";
  c.about.note = "";
  c.about.pileNote = "";
  return c;
}
