"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Block, Content, Media } from "@/content/types";

export type Path = (string | number)[];
export type SaveState = "saved" | "saving" | "error" | "idle";

/** Which case-study block the caret is in, so the toolbar knows where to put an image. */
export type ActiveBlock = { slug: string; id: string } | null;

type Ctx = {
  content: Content;
  canEdit: boolean;
  editing: boolean;
  setEditing: (v: boolean) => void;
  update: (path: Path, value: unknown) => void;
  mutate: (fn: (draft: Content) => void) => void;
  save: SaveState;
  error: string | null;
  activeBlock: ActiveBlock;
  setActiveBlock: (b: ActiveBlock) => void;
  insertMediaAfterActive: (media: Media) => void;
};

const ContentCtx = createContext<Ctx | null>(null);

export const newId = () => `b${Math.random().toString(36).slice(2, 9)}`;

function setIn(obj: unknown, path: Path, value: unknown) {
  let cur = obj as Record<string | number, unknown>;
  for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]] as Record<string | number, unknown>;
  cur[path[path.length - 1]] = value;
}

const EDIT_KEY = "cms-editing";

export function ContentProvider({
  initial,
  canEdit,
  children,
}: {
  initial: Content;
  canEdit: boolean;
  children: ReactNode;
}) {
  const [content, setContent] = useState(initial);
  const [editing, setEditingState] = useState(false);
  const [save, setSave] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [activeBlock, setActiveBlock] = useState<ActiveBlock>(null);
  const dirty = useRef(false);

  // Remember edit mode across reloads (this browser only).
  useEffect(() => {
    if (!canEdit) return;
    try {
      if (localStorage.getItem(EDIT_KEY) === "1") setEditingState(true);
    } catch {}
  }, [canEdit]);

  const setEditing = useCallback(
    (v: boolean) => {
      if (!canEdit) return;
      setEditingState(v);
      try {
        localStorage.setItem(EDIT_KEY, v ? "1" : "0");
      } catch {}
      if (!v) (document.activeElement as HTMLElement | null)?.blur?.();
    },
    [canEdit],
  );

  useEffect(() => {
    document.documentElement.toggleAttribute("data-editing", editing);
  }, [editing]);

  const mutate = useCallback((fn: (draft: Content) => void) => {
    setContent((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    dirty.current = true;
  }, []);

  const update = useCallback((path: Path, value: unknown) => mutate((d) => setIn(d, path, value)), [mutate]);

  // Autosave, debounced.
  useEffect(() => {
    if (!canEdit || !dirty.current) return;
    setSave("saving");
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/cms", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(content),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Save failed (${res.status})`);
        dirty.current = false;
        setError(null);
        setSave("saved");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Save failed");
        setSave("error");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [content, canEdit]);

  // Don't lose unsaved edits to a closed tab.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const insertMediaAfterActive = useCallback(
    (media: Media) => {
      if (!activeBlock) return;
      mutate((d) => {
        const p = d.projects.find((x) => x.slug === activeBlock.slug);
        if (!p) return;
        const i = p.body.findIndex((b) => b.id === activeBlock.id);
        const block: Block = { id: newId(), type: "media", media };
        p.body.splice(i < 0 ? p.body.length : i + 1, 0, block);
      });
    },
    [activeBlock, mutate],
  );

  const value = useMemo<Ctx>(
    () => ({
      content,
      canEdit,
      editing: canEdit && editing,
      setEditing,
      update,
      mutate,
      save,
      error,
      activeBlock,
      setActiveBlock,
      insertMediaAfterActive,
    }),
    [content, canEdit, editing, setEditing, update, mutate, save, error, activeBlock, insertMediaAfterActive],
  );

  return <ContentCtx.Provider value={value}>{children}</ContentCtx.Provider>;
}

export function useCms() {
  const c = useContext(ContentCtx);
  if (!c) throw new Error("useCms must be used inside ContentProvider");
  return c;
}

// --- uploads ---

export function pickFile(accept = "image/*,video/mp4,video/webm"): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function uploadFile(file: File): Promise<{ src: string; kind: "image" | "video" }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/cms/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data;
}
