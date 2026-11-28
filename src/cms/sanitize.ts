// Keeps rich text to a small, predictable subset so pasted or browser-generated
// markup (Google Docs spans, <font> tags, inline junk) never lands in content.json.

export const FONTS = [
  { label: "Inter", css: "var(--font-inter)" },
  { label: "Instrument Serif", css: "var(--font-serif)" },
  { label: "Geist Mono", css: "var(--font-mono)" },
] as const;

export const SIZES = [12, 13, 14, 15, 16, 18, 20, 24, 32] as const;

const TAGS = new Set(["B", "STRONG", "I", "EM", "U", "A", "BR", "SPAN", "UL", "OL", "LI", "P", "DIV"]);
const BLOCKS = new Set(["P", "DIV", "LI", "UL", "OL"]);
const FONT_CSS = new Set<string>(FONTS.map((f) => f.css));

const safeHref = (h: string) => /^(https?:|mailto:|\/|#)/i.test(h.trim());

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function unwrap(el: Element) {
  el.replaceWith(...Array.from(el.childNodes));
}

function clean(node: Element, doc: Document) {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) continue;
    if (child.nodeType !== Node.ELEMENT_NODE) {
      child.remove();
      continue;
    }
    let el = child as HTMLElement;

    // <font> comes from execCommand; turn it into a styled span.
    if (el.tagName === "FONT") {
      const span = doc.createElement("span");
      const color = el.getAttribute("color");
      const face = el.getAttribute("face");
      if (color) span.style.color = color;
      if (face) span.style.fontFamily = face;
      if (el.style.fontSize) span.style.fontSize = el.style.fontSize;
      span.append(...Array.from(el.childNodes));
      el.replaceWith(span);
      el = span;
    }

    clean(el, doc);

    if (!TAGS.has(el.tagName)) {
      unwrap(el);
      continue;
    }

    const color = el.style.color;
    const size = el.style.fontSize;
    const family = el.style.fontFamily.replace(/["']/g, "");
    const align = el.style.textAlign || el.getAttribute("align") || "";
    const href = el.getAttribute("href");

    for (const a of Array.from(el.attributes)) el.removeAttribute(a.name);

    if (el.tagName === "A") {
      if (href && safeHref(href)) el.setAttribute("href", href.trim());
      else {
        unwrap(el);
        continue;
      }
    }

    if (color) el.style.color = color;
    if (size && /^\d+(\.\d+)?px$/.test(size)) el.style.fontSize = size;
    if (family && FONT_CSS.has(family)) el.style.fontFamily = family;
    if (BLOCKS.has(el.tagName) && (align === "center" || align === "right")) el.style.textAlign = align;

    if (el.tagName === "SPAN" && !el.getAttribute("style")) unwrap(el);
    else if (el.tagName === "DIV" && !el.getAttribute("style") && el.parentElement === node && node.tagName === "DIV") {
      // Chrome wraps new lines in bare <div>s; keep them as line breaks.
      el.before(doc.createElement("br"));
      unwrap(el);
    }
  }
}

export function sanitize(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild as HTMLElement;
  clean(root, doc);
  return root.innerHTML
    .replace(/^(<br>)+/, "")
    .replace(/(<br>)+$/, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}
