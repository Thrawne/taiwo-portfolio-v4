"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { pickFile, uploadFile, useCms } from "./store";
import { FONTS, SIZES } from "./sanitize";
import {
  IconAlignCenter,
  IconAlignLeft,
  IconBold,
  IconCheck,
  IconChevron,
  IconImage,
  IconItalic,
  IconLink,
  IconList,
  IconPen,
  IconUnderline,
} from "./icons";

const GREYS = ["#171717", "#262626", "#404040", "#525252", "#737373", "#a3a3a3", "#d4d4d4", "#ffffff"];
const COLOURS = ["#16a34a", "#2563eb", "#4f46e5", "#7c3aed", "#c026d3", "#db2777", "#dc2626", "#ea580c"];

type Pop = "font" | "size" | "color" | "link" | null;

type Fmt = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  list: boolean;
  center: boolean;
  color: string;
  font: string;
  size: number;
};

const NO_FMT: Fmt = { bold: false, italic: false, underline: false, list: false, center: false, color: "#171717", font: "Inter", size: 15 };

function rgbToHex(rgb: string) {
  const m = rgb.match(/\d+/g);
  if (!m) return rgb;
  return "#" + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
}

function fieldOf(node: Node | null): HTMLElement | null {
  const el = node?.nodeType === Node.ELEMENT_NODE ? (node as Element) : node?.parentElement;
  return (el?.closest("[data-editable]") as HTMLElement | null) ?? null;
}

export function Toolbar() {
  const { canEdit, editing, setEditing, save, error, activeBlock, insertMediaAfterActive } = useCms();
  const [field, setField] = useState<HTMLElement | null>(null);
  const [fmt, setFmt] = useState<Fmt>(NO_FMT);
  const [pop, setPop] = useState<Pop>(null);
  const [popLeft, setPopLeft] = useState(0);
  const [hex, setHex] = useState("#2563eb");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const saved = useRef<Range | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // Follow the caret: which field it's in, and what formatting is under it.
  useEffect(() => {
    if (!editing) return;
    const onSel = () => {
      const sel = getSelection();
      if (!sel?.rangeCount) return;
      const f = fieldOf(sel.anchorNode);
      if (!f) return;
      setField(f);
      saved.current = sel.getRangeAt(0).cloneRange();
      const at = sel.anchorNode?.nodeType === Node.ELEMENT_NODE ? (sel.anchorNode as Element) : sel.anchorNode?.parentElement;
      const cs = at ? getComputedStyle(at) : null;
      const fam = cs?.fontFamily ?? "";
      setFmt({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        list: document.queryCommandState("insertUnorderedList"),
        center: document.queryCommandState("justifyCenter"),
        color: cs ? rgbToHex(cs.color) : NO_FMT.color,
        font: /serif/i.test(fam) && !/sans/i.test(fam) ? "Instrument Serif" : /mono/i.test(fam) ? "Geist Mono" : "Inter",
        size: cs ? Math.round(parseFloat(cs.fontSize)) : NO_FMT.size,
      });
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [editing]);

  useEffect(() => {
    if (!editing) setPop(null);
  }, [editing]);

  const rich = field?.dataset.editable === "rich";

  const restore = useCallback(() => {
    if (!field) return false;
    field.focus({ preventScroll: true });
    const sel = getSelection();
    if (saved.current && sel) {
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
    return true;
  }, [field]);

  const changed = () => field?.dispatchEvent(new Event("input", { bubbles: true }));

  const exec = (cmd: string, value?: string) => {
    if (!restore()) return;
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand(cmd, false, value);
    changed();
  };

  const setSize = (px: number) => {
    if (!restore() || !field) return;
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand("fontSize", false, "7");
    field.querySelectorAll('font[size="7"]').forEach((f) => {
      const span = document.createElement("span");
      span.style.fontSize = `${px}px`;
      span.append(...Array.from(f.childNodes));
      f.replaceWith(span);
    });
    changed();
    setPop(null);
  };

  const togglePop = (p: Pop, e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    setPopLeft(btn.offsetLeft - (scroller.current?.scrollLeft ?? 0));
    if (p === "link") {
      const a = saved.current?.startContainer.parentElement?.closest("a");
      setUrl(a?.getAttribute("href") ?? "");
    }
    setPop((cur) => (cur === p ? null : p));
  };

  const addImage = async () => {
    if (!activeBlock) return;
    const file = await pickFile();
    if (!file) return;
    setBusy("Uploading…");
    try {
      const { src, kind } = await uploadFile(file);
      insertMediaAfterActive({ src, kind, alt: file.name.replace(/\.[^.]+$/, ""), caption: "" });
      setBusy(null);
    } catch (e) {
      setBusy(e instanceof Error ? e.message : "Upload failed");
      setTimeout(() => setBusy(null), 4000);
    }
  };

  if (!canEdit) return null;

  // Every button keeps the caret where it is.
  const keep = (e: React.MouseEvent) => e.preventDefault();

  const status = busy ?? (save === "saving" ? "Saving…" : save === "error" ? "Not saved" : save === "saved" ? "Saved" : "");

  return (
    <div className="tb-anchor">
      <AnimatePresence mode="popLayout" initial={false}>
        {!editing ? (
          <motion.button
            key="pill"
            type="button"
            className="tb-pill"
            onClick={() => setEditing(true)}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
          >
            <IconPen width={16} height={16} /> Edit page
          </motion.button>
        ) : (
          <motion.div
            key="bar"
            className="tb"
            role="toolbar"
            aria-label="Formatting"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.12 }}
          >
            <div className="tb-scroll" ref={scroller} onScroll={() => setPop(null)}>
              <button type="button" className="tb-select" disabled={!rich} onMouseDown={keep} onClick={(e) => togglePop("font", e)}>
                {fmt.font} <IconChevron />
              </button>
              <button type="button" className="tb-select tb-select-sm" disabled={!rich} onMouseDown={keep} onClick={(e) => togglePop("size", e)}>
                {fmt.size}px <IconChevron />
              </button>
              <span className="tb-sep" />
              <Btn label="Bold" on={fmt.bold} disabled={!rich} onClick={() => exec("bold")}>
                <IconBold />
              </Btn>
              <Btn label="Italic" on={fmt.italic} disabled={!rich} onClick={() => exec("italic")}>
                <IconItalic />
              </Btn>
              <Btn label="Underline" on={fmt.underline} disabled={!rich} onClick={() => exec("underline")}>
                <IconUnderline />
              </Btn>
              <span className="tb-sep" />
              <button
                type="button"
                className="tb-btn"
                aria-label="Text colour"
                disabled={!rich}
                onMouseDown={keep}
                onClick={(e) => togglePop("color", e)}
              >
                <span className="tb-swatch" style={{ background: fmt.color }} />
              </button>
              <span className="tb-sep" />
              <Btn label="Align left" on={!fmt.center} disabled={!rich} onClick={() => exec("justifyLeft")}>
                <IconAlignLeft />
              </Btn>
              <Btn label="Align centre" on={fmt.center} disabled={!rich} onClick={() => exec("justifyCenter")}>
                <IconAlignCenter />
              </Btn>
              <Btn label="Bulleted list" on={fmt.list} disabled={!rich} onClick={() => exec("insertUnorderedList")}>
                <IconList />
              </Btn>
              <span className="tb-sep" />
              <button type="button" className="tb-btn" aria-label="Link" disabled={!rich} onMouseDown={keep} onClick={(e) => togglePop("link", e)}>
                <IconLink />
              </button>
              <Btn label={activeBlock ? "Add image or video below" : "Click into a case study to add media"} disabled={!activeBlock} onClick={addImage}>
                <IconImage />
              </Btn>
              <span className="tb-sep" />
              <span className={`tb-status${save === "error" && !busy ? " is-error" : ""}`} title={error ?? undefined} aria-live="polite">
                {status}
              </span>
              <button type="button" className="tb-done" onClick={() => setEditing(false)}>
                <IconCheck width={16} height={16} /> Done
              </button>
            </div>

            <AnimatePresence>
              {pop && (
                <motion.div
                  key={pop}
                  className="tb-pop"
                  style={{ left: popLeft }}
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97, transition: { duration: 0.12 } }}
                  transition={{ type: "spring", duration: 0.25, bounce: 0.1 }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).tagName !== "INPUT") e.preventDefault();
                  }}
                >
                  {pop === "font" &&
                    FONTS.map((f) => (
                      <button
                        key={f.label}
                        type="button"
                        className={`tb-opt${fmt.font === f.label ? " is-on" : ""}`}
                        style={{ fontFamily: f.css }}
                        onClick={() => {
                          exec("fontName", f.css);
                          setPop(null);
                        }}
                      >
                        {f.label}
                      </button>
                    ))}
                  {pop === "size" &&
                    SIZES.map((s) => (
                      <button key={s} type="button" className={`tb-opt${fmt.size === s ? " is-on" : ""}`} onClick={() => setSize(s)}>
                        {s}px
                      </button>
                    ))}
                  {pop === "color" && (
                    <div className="tb-colors">
                      {[GREYS, COLOURS].map((row, i) => (
                        <div key={i} className="tb-row">
                          {row.map((c) => (
                            <button
                              key={c}
                              type="button"
                              aria-label={c}
                              className={`tb-dot${fmt.color.toLowerCase() === c ? " is-on" : ""}`}
                              style={{ background: c }}
                              onClick={() => {
                                exec("foreColor", c);
                                setPop(null);
                              }}
                            />
                          ))}
                        </div>
                      ))}
                      <form
                        className="tb-custom"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (/^#[0-9a-f]{6}$/i.test(hex)) {
                            exec("foreColor", hex);
                            setPop(null);
                          }
                        }}
                      >
                        <span>Custom</span>
                        <label className="tb-dot tb-dot-input" style={{ background: hex }}>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : "#000000"} onChange={(e) => setHex(e.target.value)} />
                        </label>
                        <input className="tb-input" value={hex.toUpperCase()} onChange={(e) => setHex(e.target.value)} maxLength={7} spellCheck={false} aria-label="Hex colour" />
                      </form>
                    </div>
                  )}
                  {pop === "link" && (
                    <form
                      className="tb-link"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (url.trim()) exec("createLink", url.trim());
                        else exec("unlink");
                        setPop(null);
                      }}
                    >
                      <input className="tb-input" autoFocus placeholder="https:// or /work/…" value={url} onChange={(e) => setUrl(e.target.value)} />
                      <button type="submit" className="tb-done">
                        {url.trim() ? "Link" : "Remove"}
                      </button>
                    </form>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Btn({
  label,
  on,
  disabled,
  onClick,
  children,
}: {
  label: string;
  on?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tb-btn${on ? " is-on" : ""}`}
      aria-label={label}
      title={label}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
