"use client";

import { createElement, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useCms, type Path } from "./store";
import { escapeHtml, sanitize } from "./sanitize";

export type FocusRequest = { pos: "start" | "end" | number; n: number };

type Props = {
  path: Path;
  value: string;
  /** Rich fields keep bold/links/colour etc. Plain fields are text only. */
  rich?: boolean;
  as?: string;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
  /** Case-study block this field belongs to, for the toolbar's image button. */
  block?: { slug: string; id: string };
  /** Enter pressed (outside a list). Receives whatever was after the caret, already removed from this field. */
  onEnter?: (tailHtml: string) => void;
  /** Backspace with the caret at the very start. */
  onBackspaceAtStart?: (empty: boolean) => void;
  focusRequest?: FocusRequest;
};

// Renders like normal content; in edit mode the same element becomes writable in place.
export function Editable(props: Props) {
  const { editing } = useCms();
  const { as = "span", className, style, value, rich } = props;
  if (!editing) {
    return rich
      ? createElement(as, { className, style, dangerouslySetInnerHTML: { __html: value } })
      : createElement(as, { className, style }, value);
  }
  return <Field {...props} />;
}

function caretAtStart(el: HTMLElement) {
  const sel = getSelection();
  if (!sel?.rangeCount || !sel.isCollapsed) return false;
  const r = document.createRange();
  r.setStart(el, 0);
  r.setEnd(sel.anchorNode!, sel.anchorOffset);
  return r.toString().length === 0;
}

function inList(node: Node | null, root: HTMLElement) {
  for (let n = node; n && n !== root; n = n.parentNode) if ((n as Element).tagName === "LI") return true;
  return false;
}

/** Put the caret `pos` characters into el's text (or at the start/end). */
export function placeCaret(el: HTMLElement, pos: "start" | "end" | number) {
  el.focus({ preventScroll: true });
  const sel = getSelection();
  if (!sel) return;
  const r = document.createRange();
  if (pos === "start" || pos === "end") {
    r.selectNodeContents(el);
    r.collapse(pos === "start");
  } else {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let left = pos;
    let placed = false;
    for (let t = walker.nextNode() as Text | null; t; t = walker.nextNode() as Text | null) {
      if (left <= t.length) {
        r.setStart(t, left);
        placed = true;
        break;
      }
      left -= t.length;
    }
    if (!placed) {
      r.selectNodeContents(el);
      r.collapse(false);
    }
  }
  sel.removeAllRanges();
  sel.addRange(r);
  el.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function Field({
  path,
  value,
  rich,
  as = "span",
  className,
  style,
  placeholder,
  block,
  onEnter,
  onBackspaceAtStart,
  focusRequest,
}: Props) {
  const { update, setActiveBlock } = useCms();
  const ref = useRef<HTMLElement>(null);
  const toHtml = (v: string) => (rich ? v : escapeHtml(v));
  // React only writes the content once; after that the DOM is the source of truth
  // while you type, so re-renders never move the caret.
  // Keep the same object too: React 19 re-applies innerHTML whenever this prop's
  // identity changes, which would wipe what you just typed.
  const [initial] = useState(() => ({ __html: toHtml(value) }));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    const next = toHtml(value);
    if (el.innerHTML !== next) el.innerHTML = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    if (focusRequest && ref.current) placeCaret(ref.current, focusRequest.pos);
  }, [focusRequest]);

  const commit = () => {
    const el = ref.current;
    if (!el) return;
    // A cleared field keeps a stray <br>; drop it so the placeholder shows.
    if (!el.textContent && /^(<br>)?$/.test(el.innerHTML) && el.innerHTML) el.innerHTML = "";
    const next = rich ? sanitize(el.innerHTML) : el.innerText.replace(/\s*\n\s*/g, " ").trim();
    if (next !== value) update(path, next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const el = ref.current!;
    if (e.key === "Enter" && !e.shiftKey) {
      if (rich && inList(getSelection()?.anchorNode ?? null, el)) return; // new bullet
      e.preventDefault();
      if (!onEnter) {
        if (!rich) el.blur();
        return;
      }
      // Split the field at the caret: everything after it moves to a new block.
      const sel = getSelection()!;
      const r = sel.getRangeAt(0);
      r.deleteContents();
      const tail = document.createRange();
      tail.setStart(r.endContainer, r.endOffset);
      tail.setEnd(el, el.childNodes.length);
      const box = document.createElement("div");
      box.append(tail.extractContents());
      commit();
      onEnter(rich ? sanitize(box.innerHTML) : escapeHtml(box.innerText));
      return;
    }
    if (e.key === "Backspace" && onBackspaceAtStart && caretAtStart(el)) {
      e.preventDefault();
      commit();
      onBackspaceAtStart(el.innerText.trim().length === 0);
    }
    if (e.key === "Escape") el.blur();
  };

  const onPaste = (e: React.ClipboardEvent<HTMLElement>) => {
    e.preventDefault();
    const html = e.clipboardData.getData("text/html");
    const text = e.clipboardData.getData("text/plain");
    if (rich && html) document.execCommand("insertHTML", false, sanitize(html));
    else document.execCommand("insertText", false, text);
  };

  return createElement(as, {
    ref,
    className: [className, "cms-field"].filter(Boolean).join(" "),
    style,
    contentEditable: true,
    suppressContentEditableWarning: true,
    spellCheck: true,
    "data-editable": rich ? "rich" : "plain",
    "data-placeholder": placeholder ?? "Write something…",
    dangerouslySetInnerHTML: initial,
    onInput: commit,
    onBlur: commit,
    onKeyDown,
    onPaste,
    onFocus: () => setActiveBlock(block ?? null),
  });
}
