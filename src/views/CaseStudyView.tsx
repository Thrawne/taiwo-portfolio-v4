"use client";

import Link from "next/link";
import { useState } from "react";
import type { Block, Project } from "@/content/types";
import { useCms, newId, pickFile, uploadFile } from "@/cms/store";
import { Editable, type FocusRequest } from "@/cms/Editable";
import { EditableMedia } from "@/cms/EditableMedia";
import { BlockMenu, type MenuItem } from "@/cms/BlockMenu";
import { IconPlus } from "@/cms/icons";
import { LiveEmbed } from "@/components/LiveEmbed";
import { Reveal } from "@/components/Reveal";
import { escapeHtml } from "@/cms/sanitize";

const textOf = (html: string) => {
  if (typeof document === "undefined") return html.replace(/<[^>]+>/g, "");
  const d = document.createElement("div");
  d.innerHTML = html;
  return d.textContent ?? "";
};

export function CaseStudyView({ slug }: { slug: string }) {
  const { content, editing, mutate, update, canEdit } = useCms();
  const pi = content.projects.findIndex((p) => p.slug === slug);
  const p = content.projects[pi];
  const [focus, setFocus] = useState<{ id: string; req: FocusRequest } | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!p) return null;
  const site = content.site;
  const base = ["projects", pi] as const;
  const ready = content.projects.filter((x) => x.ready);
  const next = ready[(ready.findIndex((x) => x.slug === slug) + 1) % ready.length];

  const focusBlock = (id: string, pos: FocusRequest["pos"]) => setFocus({ id, req: { pos, n: Date.now() } });

  const withBody = (fn: (body: Block[], d: Project) => void) =>
    mutate((d) => {
      const proj = d.projects.find((x) => x.slug === slug)!;
      fn(proj.body, proj);
    });

  const insertAfter = (index: number, block: Block, focusAt: FocusRequest["pos"] | null = "start") => {
    withBody((body) => body.splice(index + 1, 0, block));
    if (focusAt !== null) focusBlock(block.id, focusAt);
  };

  const remove = (index: number) => withBody((body) => body.splice(index, 1));

  const move = (index: number, dir: -1 | 1) =>
    withBody((body) => {
      const j = index + dir;
      if (j < 0 || j >= body.length) return;
      [body[index], body[j]] = [body[j], body[index]];
    });

  const convert = (index: number, to: "p" | "h" | "todo") =>
    withBody((body) => {
      const b = body[index];
      const text = b.type === "h" || b.type === "todo" ? b.text : b.type === "p" || b.type === "list" ? textOf(b.html) : "";
      body[index] = to === "p" ? { id: b.id, type: "p", html: escapeHtml(text) } : { id: b.id, type: to, text };
    });

  // Backspace at the start of a block: merge into the paragraph above, or remove if empty.
  const backspace = (index: number, empty: boolean) => {
    const prev = p.body[index - 1];
    const cur = p.body[index];
    if (empty) {
      remove(index);
      if (prev && (prev.type === "p" || prev.type === "h" || prev.type === "list" || prev.type === "todo")) focusBlock(prev.id, "end");
      return;
    }
    if (prev?.type === "p" && cur.type === "p") {
      const prevText = textOf(prev.html);
      // Splitting trims the space at the break, so put one back when joining two sentences.
      const gap = prevText && !/\s$/.test(prevText) && !/^\s/.test(textOf(cur.html)) ? " " : "";
      const at = prevText.length + gap.length;
      withBody((body) => {
        const a = body[index - 1] as Extract<Block, { type: "p" }>;
        a.html = `${a.html}${gap}${(body[index] as Extract<Block, { type: "p" }>).html}`;
        body.splice(index, 1);
      });
      focusBlock(prev.id, at);
    }
  };

  const addMedia = async () => {
    const file = await pickFile();
    if (!file) return;
    setUploading(true);
    try {
      const { src, kind } = await uploadFile(file);
      insertAfter(p.body.length - 1, { id: newId(), type: "media", media: { src, kind, alt: file.name.replace(/\.[^.]+$/, ""), caption: "" } }, null);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const menu = (i: number, b: Block): MenuItem[] => {
    const text = b.type === "p" || b.type === "h" || b.type === "todo";
    return [
      ...(text
        ? [
            { label: "Paragraph", onSelect: () => convert(i, "p"), disabled: b.type === "p" },
            { label: "Heading", onSelect: () => convert(i, "h"), disabled: b.type === "h" },
            { label: "Note to self", onSelect: () => convert(i, "todo"), disabled: b.type === "todo" },
          ]
        : []),
      ...(b.type === "media"
        ? [
            {
              label: b.media.wide ? "Column width" : "Full width",
              onSelect: () => update([...base, "body", i, "media", "wide"], !b.media.wide),
            },
          ]
        : []),
      { label: "Move up", onSelect: () => move(i, -1), disabled: i === 0 },
      { label: "Move down", onSelect: () => move(i, 1), disabled: i === p.body.length - 1 },
      { label: "Delete", onSelect: () => remove(i), danger: true },
    ];
  };

  const renderBlock = (b: Block, i: number) => {
    const path = [...base, "body", i];
    const fr = focus?.id === b.id ? focus.req : undefined;
    const block = { slug, id: b.id };
    switch (b.type) {
      case "h":
        return (
          <Editable
            as="h2"
            path={[...path, "text"]}
            value={b.text}
            placeholder="Heading"
            block={block}
            focusRequest={fr}
            onEnter={(tail) => insertAfter(i, { id: newId(), type: "p", html: tail })}
            onBackspaceAtStart={(empty) => backspace(i, empty)}
          />
        );
      case "p":
        return (
          <Editable
            as="div"
            className="p"
            rich
            path={[...path, "html"]}
            value={b.html}
            placeholder="Write, or press Enter for a new paragraph"
            block={block}
            focusRequest={fr}
            onEnter={(tail) => insertAfter(i, { id: newId(), type: "p", html: tail })}
            onBackspaceAtStart={(empty) => backspace(i, empty)}
          />
        );
      case "list":
        return (
          <Editable
            as="div"
            className="p"
            rich
            path={[...path, "html"]}
            value={b.html}
            block={block}
            focusRequest={fr}
            onBackspaceAtStart={(empty) => empty && backspace(i, true)}
          />
        );
      case "media":
        return (
          <figure className={`figure${b.media.wide ? " wide" : ""}`}>
            <div className="frame media-slot">
              <EditableMedia path={[...path, "media"]} media={b.media} />
            </div>
            {(editing || b.media.caption) && (
              <Editable as="figcaption" path={[...path, "media", "caption"]} value={b.media.caption ?? ""} placeholder="Add a caption" block={block} />
            )}
          </figure>
        );
      case "pair":
        return (
          <figure className="figure wide">
            <div className="pair">
              {b.items.map((m, j) => (
                <div className="frame media-slot" key={j}>
                  <EditableMedia path={[...path, "items", j]} media={m} />
                </div>
              ))}
            </div>
            {(editing || b.caption) && (
              <Editable as="figcaption" path={[...path, "caption"]} value={b.caption ?? ""} placeholder="Add a caption" block={block} />
            )}
          </figure>
        );
      case "live":
        return (
          <>
            {editing && (
              <label className="cms-inline-input">
                <span>Embed URL</span>
                <input value={b.url} onChange={(e) => update([...path, "url"], e.target.value)} spellCheck={false} />
              </label>
            )}
            <LiveEmbed url={b.url} caption={editing ? undefined : b.caption} />
            {editing && (
              <Editable as="figcaption" className="caption" path={[...path, "caption"]} value={b.caption ?? ""} placeholder="Add a caption" block={block} />
            )}
          </>
        );
      case "todo":
        if (!canEdit) return null;
        return (
          <div className="todo">
            <b>To fill in:</b>{" "}
            <Editable
              path={[...path, "text"]}
              value={b.text}
              block={block}
              focusRequest={fr}
              onEnter={() => insertAfter(i, { id: newId(), type: "p", html: "" })}
              onBackspaceAtStart={(empty) => backspace(i, empty)}
            />
          </div>
        );
    }
  };

  const meta: [string, keyof Project][] = [
    ["Client", "client"],
    ["Role", "role"],
    ["Year", "year"],
    ["Status", "status"],
  ];

  return (
    <article className="page">
      <Link href="/#work" className="back">
        ← Work
      </Link>

      <Reveal i={0} className="cs-head">
        <Editable as="h1" path={[...base, "name"]} value={p.name} placeholder="Project name" />
        <Editable as="p" className="cs-one" path={[...base, "oneLiner"]} value={p.oneLiner} placeholder="One line on what it is" />
        {p.link && !editing && (
          <a className="btn btn-ghost" style={{ marginTop: 16 }} href={p.link.href} target="_blank" rel="noreferrer">
            Try it live <span aria-hidden>↗</span>
          </a>
        )}
        {editing && (
          <label className="cms-inline-input" style={{ marginTop: 16 }}>
            <span>Live link</span>
            <input
              value={p.link?.href ?? ""}
              placeholder="https://… (leave empty to hide the button)"
              spellCheck={false}
              onChange={(e) => {
                const href = e.target.value.trim();
                update([...base, "link"], href ? { href, label: href.replace(/^https?:\/\//, "").replace(/\/$/, "") } : undefined);
              }}
            />
          </label>
        )}
      </Reveal>

      <Reveal i={1}>
        <dl className="meta">
          {meta
            .filter(([, k]) => editing || p[k])
            .map(([label, k]) => (
              <div key={k}>
                <dt>{label}</dt>
                <Editable as="dd" path={[...base, k]} value={String(p[k] ?? "")} placeholder="—" />
              </div>
            ))}
        </dl>
      </Reveal>

      <Reveal i={2}>
        <figure className="figure wide hero-media">
          <div className="frame media-slot">
            <EditableMedia path={[...base, "cover"]} media={p.cover} eager />
          </div>
        </figure>
      </Reveal>

      <div className="cs-body">
        {p.body.map((b, i) => (
          <div key={b.id} className={`blk blk-${b.type}`}>
            {editing && <BlockMenu items={menu(i, b)} />}
            {renderBlock(b, i)}
          </div>
        ))}

        {editing && (
          <div className="blk-add" contentEditable={false}>
            <button type="button" onClick={() => insertAfter(p.body.length - 1, { id: newId(), type: "p", html: "" })}>
              <IconPlus /> Paragraph
            </button>
            <button type="button" onClick={() => insertAfter(p.body.length - 1, { id: newId(), type: "h", text: "" })}>
              <IconPlus /> Heading
            </button>
            <button type="button" onClick={addMedia} disabled={uploading}>
              <IconPlus /> {uploading ? "Uploading…" : "Image or video"}
            </button>
            <button type="button" onClick={() => insertAfter(p.body.length - 1, { id: newId(), type: "todo", text: "" })}>
              <IconPlus /> Note to self
            </button>
          </div>
        )}
      </div>

      <div className="end-cta">
        <h2>Building something like this?</h2>
        <p>Tell me what you&rsquo;re working on and where it&rsquo;s stuck.</p>
        <div className="cta-row" style={{ justifyContent: "center", marginTop: 0 }}>
          <a className="btn btn-primary" href={site.cal} target="_blank" rel="noreferrer">
            {content.home.ctaPrimary}
          </a>
          <a className="btn btn-ghost" href={`mailto:${site.email}`}>
            {content.home.ctaSecondary}
          </a>
        </div>
      </div>

      {next && next.slug !== slug && (
        <Link href={`/work/${next.slug}`} className="next">
          <span>Next</span>
          <b style={{ fontWeight: 500 }}>{next.name} →</b>
        </Link>
      )}
    </article>
  );
}
